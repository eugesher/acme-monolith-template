import type {
  IProductSoldOutArchiveLifecycleArchiveCommand,
  IProductSoldOutArchiveLifecycleArchiveView,
} from '../types';

export interface IProductSoldOutArchiveLifecyclePort {
  archive(
    command: IProductSoldOutArchiveLifecycleArchiveCommand,
  ): Promise<IProductSoldOutArchiveLifecycleArchiveView>;
}

export const PRODUCT_SOLD_OUT_ARCHIVE_LIFECYCLE_PORT = Symbol(
  'PRODUCT_SOLD_OUT_ARCHIVE_LIFECYCLE_PORT',
);
