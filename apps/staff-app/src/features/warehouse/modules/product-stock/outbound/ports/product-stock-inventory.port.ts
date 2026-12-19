import type {
  IProductStockInventoryAddCommand,
  IProductStockInventoryAddView,
  IProductStockInventoryLockCommand,
} from '../types';

export interface IProductStockInventoryPort {
  lock(command: IProductStockInventoryLockCommand): Promise<void>;
  add(command: IProductStockInventoryAddCommand): Promise<IProductStockInventoryAddView>;
}

export const PRODUCT_STOCK_INVENTORY_PORT = Symbol('PRODUCT_STOCK_INVENTORY_PORT');
