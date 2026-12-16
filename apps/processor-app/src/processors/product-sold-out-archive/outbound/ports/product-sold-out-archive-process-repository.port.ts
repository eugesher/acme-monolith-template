import type { IProductSoldOutArchiveProcessProductRecord } from '../types';

export interface IProductSoldOutArchiveProcessRepositoryPort {
  findActiveSoldOutMany(): Promise<IProductSoldOutArchiveProcessProductRecord[]>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_PROCESS_REPOSITORY_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_PROCESS_REPOSITORY_PORT',
);
