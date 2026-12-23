import type { IProductStockPostSubtractInventoryLockIsInStockCommand } from '../types';

export interface IProductStockPostSubtractInventoryPort {
  lockIsInStock(command: IProductStockPostSubtractInventoryLockIsInStockCommand): Promise<boolean>;
}

export const PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT = Symbol(
  'PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT',
);
