import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import {
  PRODUCT_CORE_PORT,
  ProductCoreArchiveOutcomeEnum,
  type IProductCorePort,
} from '@acme-core/contracts/product';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_PRODUCT_PORT,
  type IProductSoldOutArchiveProductCommand,
  type IProductSoldOutArchiveProductPort,
  type IProductSoldOutArchiveProductView,
} from '../../outbound';

@Injectable()
export class ProductSoldOutArchiveProductCoreAdapter implements IProductSoldOutArchiveProductPort {
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveProductPort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_PRODUCT_PORT,
    useClass: ProductSoldOutArchiveProductCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_CORE_PORT)
    private readonly product: IProductCorePort,
  ) {}

  public async archive(
    command: IProductSoldOutArchiveProductCommand,
  ): Promise<IProductSoldOutArchiveProductView> {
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
