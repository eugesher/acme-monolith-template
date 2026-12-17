import type {
  IProductSoldOutArchiveInventoryLockCommand,
  IProductSoldOutArchiveInventoryLockView,
} from '../types';

export interface IProductSoldOutArchiveInventoryPort {
  lock(
    command: IProductSoldOutArchiveInventoryLockCommand,
  ): Promise<IProductSoldOutArchiveInventoryLockView[]>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_INVENTORY_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_INVENTORY_PORT',
);
