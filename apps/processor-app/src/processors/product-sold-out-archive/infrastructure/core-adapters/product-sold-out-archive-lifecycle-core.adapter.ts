import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import {
  PRODUCT_CORE_PORT,
  ProductCoreArchiveOutcomeEnum,
  type IProductCorePort,
} from '@acme-core/contracts/product';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_LIFECYCLE_PORT,
  type IProductSoldOutArchiveLifecycleArchiveCommand,
  type IProductSoldOutArchiveLifecycleArchiveView,
  type IProductSoldOutArchiveLifecyclePort,
} from '../../outbound';

@Injectable()
export class ProductSoldOutArchiveLifecycleCoreAdapter implements IProductSoldOutArchiveLifecyclePort {
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveLifecyclePort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_LIFECYCLE_PORT,
    useClass: ProductSoldOutArchiveLifecycleCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_CORE_PORT)
    private readonly product: IProductCorePort,
  ) {}

  public async archive(
    command: IProductSoldOutArchiveLifecycleArchiveCommand,
  ): Promise<IProductSoldOutArchiveLifecycleArchiveView> {
    const { productId } = command;
    const archiveResult = await this.product.archive({
      productId,
      expectedVersion: undefined,
      actorType: LedgerActorTypeEnum.SYSTEM,
      actorId: null,
    });
    const { outcome } = archiveResult;

    return { archived: outcome === ProductCoreArchiveOutcomeEnum.ARCHIVED };
  }
}
