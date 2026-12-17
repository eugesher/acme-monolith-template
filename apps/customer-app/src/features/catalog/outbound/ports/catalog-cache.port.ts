import type { ICatalogCacheReadCommand, ICatalogCacheReadView } from '../types';

export interface ICatalogCachePort {
  read(command: ICatalogCacheReadCommand): Promise<ICatalogCacheReadView>;
}

export const CATALOG_CACHE_PORT = Symbol('CATALOG_CACHE_PORT');
