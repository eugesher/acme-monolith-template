import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_CORE_PORT,
  ProductCoreArchiveOutcomeEnum,
  type IProductCorePort,
} from '@acme-core/contracts/product';

import {
  PRODUCT_STOCK_POST_SUBTRACT_LIFECYCLE_PORT,
  type IProductStockPostSubtractLifecycleArchiveCommand,
  type IProductStockPostSubtractLifecycleArchiveView,
  type IProductStockPostSubtractLifecyclePort,
} from '../../outbound';

@Injectable()
export class ProductStockPostSubtractLifecycleCoreAdapter implements IProductStockPostSubtractLifecyclePort {
  public static readonly PROVIDER: ClassProvider<IProductStockPostSubtractLifecyclePort> = {
    provide: PRODUCT_STOCK_POST_SUBTRACT_LIFECYCLE_PORT,
    useClass: ProductStockPostSubtractLifecycleCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_CORE_PORT)
    private readonly product: IProductCorePort,
  ) {}

  public async archive(
    command: IProductStockPostSubtractLifecycleArchiveCommand,
  ): Promise<IProductStockPostSubtractLifecycleArchiveView> {
    const { productId, actorType, actorId } = command;
    const archiveResult = await this.product.archive({
      productId,
      expectedVersion: undefined,
      actorType,
      actorId,
    });
    const { outcome } = archiveResult;

    return { archived: outcome === ProductCoreArchiveOutcomeEnum.ARCHIVED };
  }
}
