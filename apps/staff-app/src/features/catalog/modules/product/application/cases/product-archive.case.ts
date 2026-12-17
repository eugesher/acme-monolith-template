import { Inject, Injectable } from '@nestjs/common';

import {
  ProductGetOneModel,
  ProductNotFoundException,
  ProductVersionMismatchException,
} from '../../domain';
import {
  PRODUCT_LIFECYCLE_PORT,
  PRODUCT_TRANSACTION_PORT,
  ProductLifecycleArchiveOutcomeEnum,
  type IProductLifecyclePort,
  type IProductTransactionPort,
} from '../../outbound';
import { ProductAccessService } from '../services/product-access.service';
import type { IProductArchiveCommand, IProductView } from '../types';

@Injectable()
export class ProductArchiveCase {
  constructor(
    private readonly accessService: ProductAccessService,
    @Inject(PRODUCT_LIFECYCLE_PORT)
    private readonly lifecycle: IProductLifecyclePort,
    @Inject(PRODUCT_TRANSACTION_PORT)
    private readonly transaction: IProductTransactionPort,
  ) {}

  public async execute(command: IProductArchiveCommand): Promise<IProductView> {
    const product = await this.transaction.run(() => this.archive(command));

    return product.toSnapshot();
  }

  private async archive(command: IProductArchiveCommand): Promise<ProductGetOneModel> {
    const { productId, expectedVersion, actorId } = command;
    const archiveResult = await this.lifecycle.archive({ productId, expectedVersion, actorId });
    const { outcome, currentVersion } = archiveResult;

    if (outcome === ProductLifecycleArchiveOutcomeEnum.NOT_FOUND) {
      throw new ProductNotFoundException(productId);
    }

    if (outcome === ProductLifecycleArchiveOutcomeEnum.VERSION_MISMATCH) {
      throw new ProductVersionMismatchException(productId, expectedVersion, currentVersion);
    }

    return await this.accessService.load({ productId }, ProductGetOneModel.reconstitute);
  }
}
