import type { IPage, PortToken } from '@acme-libs/toolkit';

import type { ICatalogCacheReadCommand, ICatalogProductView } from '../types';

export interface ICatalogCachePort {
  read(command: ICatalogCacheReadCommand): Promise<IPage<ICatalogProductView>>;
}

export const CATALOG_CACHE_PORT: PortToken<ICatalogCachePort> = Symbol('CATALOG_CACHE_PORT');
