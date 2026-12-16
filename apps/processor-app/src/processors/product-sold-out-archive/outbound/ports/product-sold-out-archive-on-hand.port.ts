import type {
  IProductSoldOutArchiveOnHandLockCommand,
  IProductSoldOutArchiveOnHandView,
} from '../types';

export interface IProductSoldOutArchiveOnHandPort {
  lock(
    command: IProductSoldOutArchiveOnHandLockCommand,
  ): Promise<IProductSoldOutArchiveOnHandView[]>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_ON_HAND_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_ON_HAND_PORT',
);
