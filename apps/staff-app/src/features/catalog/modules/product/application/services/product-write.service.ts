import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { OccRetryHelper } from '@acme-libs/toolkit';

import {
  ProductNotFoundException,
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
    @Inject(PRODUCT_OCC_RETRY_ATTEMPTS_TOKEN)
    private readonly occRetryAttempts: number,
    @Inject(PRODUCT_TRANSACTION_PORT)
    private readonly transaction: IProductTransactionPort,
    @InjectPinoLogger(ProductWriteService.name)
    private readonly logger: PinoLogger,
  ) {}

  public async write<TProduct extends ProductAggregate, TAnswer>(
    command: IProductWriteCommand,
    reconstitute: (record: IProductReconstitute) => TProduct,
    mutate: (product: TProduct) => TAnswer,
    verify?: () => Promise<void>,
  ): Promise<IProductWriteView<TProduct, TAnswer>> {
    const { productId, expectedVersion } = command;
    const maxAttempts = expectedVersion === undefined ? this.occRetryAttempts : 1;

    return await OccRetryHelper.run(() => this.attempt(command, reconstitute, mutate, verify), {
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
    });
  }

  private async attempt<TProduct extends ProductAggregate, TAnswer>(
    command: IProductWriteCommand,
    reconstitute: (record: IProductReconstitute) => TProduct,
    mutate: (product: TProduct) => TAnswer,
    verify?: () => Promise<void>,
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
      this.save(productUpdatePayload, reconstitute, verify),
    );

    return { product: savedProduct, answer };
  }

  private async save<TProduct extends ProductAggregate>(
    productUpdatePayload: IProductUpdatePayload,
    reconstitute: (record: IProductReconstitute) => TProduct,
    verify?: () => Promise<void>,
  ): Promise<TProduct> {
    const { id: productId } = productUpdatePayload;
    const isUpdated = await this.repository.update(productUpdatePayload);

    if (!isUpdated) {
      const currentProduct = await this.load(productId, reconstitute);

      throw new ProductWriteConflictError(productId, currentProduct.version);
    }

    await verify?.();

    return await this.load(productId, reconstitute);
  }

  private async load<TProduct>(
    productId: string,
    reconstitute: (record: IProductReconstitute) => TProduct,
  ): Promise<TProduct> {
    const productRecord = await this.repository.findOne(productId);

    if (!productRecord) {
      throw new ProductNotFoundException(productId);
    }

    return reconstitute(productRecord);
  }
}
