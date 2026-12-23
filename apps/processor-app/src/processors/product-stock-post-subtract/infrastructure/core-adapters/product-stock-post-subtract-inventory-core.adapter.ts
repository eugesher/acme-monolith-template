import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_STOCK_CORE_PORT,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT,
  type IProductStockPostSubtractInventoryLockIsInStockCommand,
  type IProductStockPostSubtractInventoryPort,
} from '../../outbound';

@Injectable()
export class ProductStockPostSubtractInventoryCoreAdapter implements IProductStockPostSubtractInventoryPort {
  public static readonly PROVIDER: ClassProvider<IProductStockPostSubtractInventoryPort> = {
    provide: PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT,
    useClass: ProductStockPostSubtractInventoryCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lockIsInStock(
    command: IProductStockPostSubtractInventoryLockIsInStockCommand,
  ): Promise<boolean> {
    const { productId } = command;

    return await this.productStock.lockIsInStock({ productId });
  }
}
