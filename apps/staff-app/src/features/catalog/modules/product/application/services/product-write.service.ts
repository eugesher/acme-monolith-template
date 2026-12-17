import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { OccRetryHelper } from '@acme-libs/toolkit';

import {
  ProductVersionConflictException,
  ProductVersionMismatchException,
  type IProductReconstitute,
  type IProductUpdatePayload,
  type ProductAggregate,
} from '../../domain';
import {
  PRODUCT_OCC_RETRY_ATTEMPTS_TOKEN,
  PRODUCT_TRANSACTION_PORT,
  PRODUCT_WRITE_REPOSITORY_PORT,
  type IProductTransactionPort,
  type IProductWriteRepositoryPort,
} from '../../outbound';
import { ProductWriteConflictError } from '../errors/product-write-conflict.error';
import { ProductAccessService } from './product-access.service';
import type { IProductWriteCommand, IProductWriteView } from '../types';

@Injectable()
export class ProductWriteService {
  constructor(
    private readonly accessService: ProductAccessService,
    @Inject(PRODUCT_WRITE_REPOSITORY_PORT)
    private readonly repository: IProductWriteRepositoryPort,
    @Inject(PRODUCT_TRANSACTION_PORT)
    private readonly transaction: IProductTransactionPort,
    @Inject(PRODUCT_OCC_RETRY_ATTEMPTS_TOKEN)
    private readonly occRetryAttempts: number,
    @InjectPinoLogger(ProductWriteService.name)
    private readonly logger: PinoLogger,
  ) {}

  public async write<TProduct extends ProductAggregate, TAnswer>(
    command: IProductWriteCommand,
    reconstitute: (record: IProductReconstitute) => TProduct,
    mutate: (product: TProduct) => TAnswer,
    afterUpdate?: (product: TProduct) => Promise<void>,
  ): Promise<IProductWriteView<TProduct, TAnswer>> {
    const { productId, expectedVersion } = command;
    const maxAttempts = expectedVersion === undefined ? this.occRetryAttempts : 1;

    return await OccRetryHelper.run(
      () => this.attempt(command, reconstitute, mutate, afterUpdate),
      {
        subject: 'Product',
        logger: this.logger,
        maxAttempts,
        isConflict: (error): error is ProductWriteConflictError =>
          error instanceof ProductWriteConflictError,
        retryContext: (conflict) => ({ id: productId, version: conflict.currentVersion }),
        exhaustedContext: () => ({ id: productId }),
        onExhausted: (conflict, attempts) => {
          if (expectedVersion !== undefined) {
            throw new ProductVersionMismatchException(
              productId,
              expectedVersion,
              conflict.currentVersion,
            );
          }

          throw new ProductVersionConflictException(productId, attempts, conflict.currentVersion);
        },
      },
    );
  }

  private async attempt<TProduct extends ProductAggregate, TAnswer>(
    command: IProductWriteCommand,
    reconstitute: (record: IProductReconstitute) => TProduct,
    mutate: (product: TProduct) => TAnswer,
    afterUpdate?: (product: TProduct) => Promise<void>,
  ): Promise<IProductWriteView<TProduct, TAnswer>> {
    const { productId, expectedVersion } = command;
    const product = await this.accessService.load({ productId }, reconstitute);

    product.assertExpectedVersion(expectedVersion);

    const versionAsRead = product.version;
    const answer = mutate(product);

    if (product.version === versionAsRead) {
      return { product, answer };
    }

    const productUpdatePayload = product.toUpdatePayload(versionAsRead);
    const savedProduct = await this.transaction.run(() =>
      this.save(
        command,
        productUpdatePayload,
        reconstitute,
        async () => await afterUpdate?.(product),
      ),
    );

    return { product: savedProduct, answer };
  }

  private async save<TProduct extends ProductAggregate>(
    command: IProductWriteCommand,
    productUpdatePayload: IProductUpdatePayload,
    reconstitute: (record: IProductReconstitute) => TProduct,
    afterUpdate: () => Promise<void>,
  ): Promise<TProduct> {
    const { productId } = command;
    const isUpdated = await this.repository.update(productUpdatePayload);

    if (!isUpdated) {
      const currentProduct = await this.accessService.load({ productId }, reconstitute);

      throw new ProductWriteConflictError(productId, currentProduct.version);
    }

    await afterUpdate();

    return await this.accessService.load({ productId }, reconstitute);
  }
}
