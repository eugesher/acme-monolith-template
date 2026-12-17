import type {
  IProductStockPostSubtractLifecycleArchiveCommand,
  IProductStockPostSubtractLifecycleArchiveView,
} from '../types';

export interface IProductStockPostSubtractLifecyclePort {
  archive(
    command: IProductStockPostSubtractLifecycleArchiveCommand,
  ): Promise<IProductStockPostSubtractLifecycleArchiveView>;
}

export const PRODUCT_STOCK_POST_SUBTRACT_LIFECYCLE_PORT = Symbol(
  'PRODUCT_STOCK_POST_SUBTRACT_LIFECYCLE_PORT',
);
