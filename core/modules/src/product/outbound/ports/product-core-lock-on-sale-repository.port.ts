import type { IProductCoreLockOnSaleRecord } from '../types';

export interface IProductCoreLockOnSaleRepositoryPort {
  lockMany(productIds: readonly string[]): Promise<IProductCoreLockOnSaleRecord[]>;
}

export const PRODUCT_CORE_LOCK_ON_SALE_REPOSITORY_PORT = Symbol(
  'PRODUCT_CORE_LOCK_ON_SALE_REPOSITORY_PORT',
);
