import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_STOCK_CORE_PORT,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_INVENTORY_PORT,
  type IProductSoldOutArchiveInventoryLockIsInStockCommand,
  type IProductSoldOutArchiveInventoryPort,
} from '../../outbound';

@Injectable()
export class ProductSoldOutArchiveInventoryCoreAdapter implements IProductSoldOutArchiveInventoryPort {
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveInventoryPort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_INVENTORY_PORT,
    useClass: ProductSoldOutArchiveInventoryCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lockIsInStock(
    command: IProductSoldOutArchiveInventoryLockIsInStockCommand,
  ): Promise<boolean> {
    const { productId } = command;

    return await this.productStock.lockIsInStock({ productId });
  }
}
