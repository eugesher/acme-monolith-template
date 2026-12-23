import type { IProductSoldOutArchiveInventoryLockIsInStockCommand } from '../types';

export interface IProductSoldOutArchiveInventoryPort {
  lockIsInStock(command: IProductSoldOutArchiveInventoryLockIsInStockCommand): Promise<boolean>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_INVENTORY_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_INVENTORY_PORT',
);
