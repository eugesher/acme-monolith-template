import type { IProductInventoryLockIsInStockCommand } from '../types';

export interface IProductInventoryPort {
  lockIsInStock(command: IProductInventoryLockIsInStockCommand): Promise<boolean>;
}

export const PRODUCT_INVENTORY_PORT = Symbol('PRODUCT_INVENTORY_PORT');
