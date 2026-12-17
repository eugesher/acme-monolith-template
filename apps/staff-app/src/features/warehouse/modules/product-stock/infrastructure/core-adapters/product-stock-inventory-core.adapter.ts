import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  PRODUCT_STOCK_CORE_PORT,
  ProductStockCoreMovementKindEnum,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  PRODUCT_STOCK_INVENTORY_PORT,
  type IProductStockInventoryAddCommand,
  type IProductStockInventoryAddView,
  type IProductStockInventoryLockCommand,
  type IProductStockInventoryPort,
} from '../../outbound';

@Injectable()
export class ProductStockInventoryCoreAdapter implements IProductStockInventoryPort {
  public static readonly PROVIDER: ClassProvider<IProductStockInventoryPort> = {
    provide: PRODUCT_STOCK_INVENTORY_PORT,
    useClass: ProductStockInventoryCoreAdapter,
  };

  constructor(
    @Inject(PRODUCT_STOCK_CORE_PORT)
    private readonly productStock: IProductStockCorePort,
  ) {}

  public async lock(command: IProductStockInventoryLockCommand): Promise<void> {
    const { productId } = command;

    await this.productStock.lock({ productIds: [productId] });
  }

  public async add(
    command: IProductStockInventoryAddCommand,
  ): Promise<IProductStockInventoryAddView> {
    const { productId, quantity } = command;
    const moveView = await this.productStock.move({
      kind: ProductStockCoreMovementKindEnum.ADD,
      movements: [{ productId, quantity, orderProductId: null }],
    });
    const [productStock] = moveView.productStocks;
    const [onHand] = moveView.stock;

    return {
      productStockId: productStock.id,
      createdAt: productStock.createdAt,
      quantity: onHand.quantity,
    };
  }
}
