import type { IProductInventoryLockCommand, IProductInventoryLockView } from '../types';

export interface IProductInventoryPort {
  lock(command: IProductInventoryLockCommand): Promise<IProductInventoryLockView[]>;
}

export const PRODUCT_INVENTORY_PORT = Symbol('PRODUCT_INVENTORY_PORT');
