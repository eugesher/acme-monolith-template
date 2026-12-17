import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import {
  PRODUCT_CORE_PORT,
  ProductCoreArchiveOutcomeEnum,
  type IProductCorePort,
} from '@acme-core/contracts/product';

import {
  PRODUCT_LIFECYCLE_PORT,
  ProductLifecycleArchiveOutcomeEnum,
  type IProductLifecycleArchiveCommand,
  type IProductLifecycleArchiveView,
  type IProductLifecyclePort,
} from '../../outbound';

@Injectable()
export class ProductLifecycleCoreAdapter implements IProductLifecyclePort {
  public static readonly PROVIDER: ClassProvider<IProductLifecyclePort> = {
    provide: PRODUCT_LIFECYCLE_PORT,
    useClass: ProductLifecycleCoreAdapter,
  };

  private static readonly OUTCOMES: Record<
    ProductCoreArchiveOutcomeEnum,
    IProductLifecycleArchiveView['outcome']
  > = {
    [ProductCoreArchiveOutcomeEnum.ARCHIVED]: ProductLifecycleArchiveOutcomeEnum.ARCHIVED,
    [ProductCoreArchiveOutcomeEnum.ALREADY_ARCHIVED]:
      ProductLifecycleArchiveOutcomeEnum.ALREADY_ARCHIVED,
    [ProductCoreArchiveOutcomeEnum.NOT_FOUND]: ProductLifecycleArchiveOutcomeEnum.NOT_FOUND,
    [ProductCoreArchiveOutcomeEnum.VERSION_MISMATCH]:
      ProductLifecycleArchiveOutcomeEnum.VERSION_MISMATCH,
  };

  constructor(
    @Inject(PRODUCT_CORE_PORT)
    private readonly product: IProductCorePort,
  ) {}

  public async archive(
    command: IProductLifecycleArchiveCommand,
  ): Promise<IProductLifecycleArchiveView> {
    const { productId, expectedVersion, actorId } = command;
    const archiveView = await this.product.archive({
      productId,
      expectedVersion,
      actorType: LedgerActorTypeEnum.STAFF_USER,
      actorId,
    });
    const { outcome, currentVersion } = archiveView;

    return { outcome: ProductLifecycleCoreAdapter.OUTCOMES[outcome], currentVersion };
  }
}
