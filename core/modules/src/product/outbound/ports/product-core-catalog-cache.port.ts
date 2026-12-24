import type { PortToken } from '@acme-libs/toolkit';

export interface IProductCoreCatalogCachePort {
  invalidate(): Promise<void>;
}

export const PRODUCT_CORE_CATALOG_CACHE_PORT: PortToken<IProductCoreCatalogCachePort> = Symbol(
  'PRODUCT_CORE_CATALOG_CACHE_PORT',
);
