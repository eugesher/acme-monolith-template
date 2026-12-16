import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_STOCK_CORE_PORT,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_ON_HAND_PORT,
  type IProductSoldOutArchiveOnHandLockCommand,
  type IProductSoldOutArchiveOnHandPort,
  type IProductSoldOutArchiveOnHandView,
} from '../../outbound';

@Injectable()
export class ProductSoldOutArchiveOnHandCoreAdapter implements IProductSoldOutArchiveOnHandPort {
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveOnHandPort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_ON_HAND_PORT,
    useClass: ProductSoldOutArchiveOnHandCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lock(
    command: IProductSoldOutArchiveOnHandLockCommand,
  ): Promise<IProductSoldOutArchiveOnHandView[]> {
    const { productIds } = command;

    return await this.productStock.lock({ productIds });
  }
}
