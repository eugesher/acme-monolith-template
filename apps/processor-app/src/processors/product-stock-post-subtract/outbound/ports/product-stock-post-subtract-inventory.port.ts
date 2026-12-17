import type {
  IProductStockPostSubtractInventoryLockCommand,
  IProductStockPostSubtractInventoryLockView,
} from '../types';

export interface IProductStockPostSubtractInventoryPort {
  lock(
    command: IProductStockPostSubtractInventoryLockCommand,
  ): Promise<IProductStockPostSubtractInventoryLockView[]>;
}

export const PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT = Symbol(
  'PRODUCT_STOCK_POST_SUBTRACT_INVENTORY_PORT',
);
