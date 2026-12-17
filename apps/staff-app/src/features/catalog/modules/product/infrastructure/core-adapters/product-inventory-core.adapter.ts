import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_STOCK_CORE_PORT,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  PRODUCT_INVENTORY_PORT,
  type IProductInventoryLockCommand,
  type IProductInventoryLockView,
  type IProductInventoryPort,
} from '../../outbound';

@Injectable()
export class ProductInventoryCoreAdapter implements IProductInventoryPort {
  public static readonly PROVIDER: ClassProvider<IProductInventoryPort> = {
    provide: PRODUCT_INVENTORY_PORT,
    useClass: ProductInventoryCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lock(command: IProductInventoryLockCommand): Promise<IProductInventoryLockView[]> {
    const { productIds } = command;

    return await this.productStock.lock({ productIds });
  }
}
