import type {
  IProductSoldOutArchiveProductCommand,
  IProductSoldOutArchiveProductView,
} from '../types';

export interface IProductSoldOutArchiveProductPort {
  archive(
    command: IProductSoldOutArchiveProductCommand,
  ): Promise<IProductSoldOutArchiveProductView>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_PRODUCT_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_PRODUCT_PORT',
);
