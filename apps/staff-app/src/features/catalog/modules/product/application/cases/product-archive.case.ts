import { Inject, Injectable } from '@nestjs/common';

import {
  ProductAlreadyArchivedException,
  ProductGetOneModel,
  ProductNotFoundException,
  ProductVersionMismatchException,
} from '../../domain';
import {
  PRODUCT_STATUS_PORT,
  PRODUCT_TRANSACTION_PORT,
  ProductStatusArchiveOutcomeEnum,
  type IProductStatusPort,
  type IProductTransactionPort,
} from '../../outbound';
import { ProductAccessService } from '../services/product-access.service';
import type { IProductArchiveCommand, IProductView } from '../types';

@Injectable()
export class ProductArchiveCase {
  constructor(
    private readonly accessService: ProductAccessService,
    @Inject(PRODUCT_STATUS_PORT)
    private readonly status: IProductStatusPort,
    @Inject(PRODUCT_TRANSACTION_PORT)
    private readonly transaction: IProductTransactionPort,
  ) {}

  public async execute(command: IProductArchiveCommand): Promise<IProductView> {
    const product = await this.transaction.run(() => this.archive(command));

    return product.toSnapshot();
  }

  private async archive(command: IProductArchiveCommand): Promise<ProductGetOneModel> {
    const { productId, expectedVersion, actorId } = command;
    const archiveResult = await this.status.archive({ productId, expectedVersion, actorId });
    const { outcome, currentVersion } = archiveResult;

    if (outcome === ProductStatusArchiveOutcomeEnum.NOT_FOUND) {
      throw new ProductNotFoundException(productId);
    }

    if (outcome === ProductStatusArchiveOutcomeEnum.VERSION_MISMATCH) {
      throw new ProductVersionMismatchException(productId, expectedVersion, currentVersion);
    }

    if (outcome === ProductStatusArchiveOutcomeEnum.ALREADY_ARCHIVED) {
      throw new ProductAlreadyArchivedException(productId);
    }

    return await this.accessService.load({ productId }, ProductGetOneModel.reconstitute);
  }
}
