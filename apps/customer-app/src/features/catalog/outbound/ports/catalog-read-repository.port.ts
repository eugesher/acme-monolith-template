import type { PortToken } from '@acme-libs/toolkit';

import type { ICatalogListQuery, ICatalogProductView } from '../types';

export interface ICatalogReadRepositoryPort {
  list(query: ICatalogListQuery): Promise<[ICatalogProductView[], number]>;
}

export const CATALOG_READ_REPOSITORY_PORT: PortToken<ICatalogReadRepositoryPort> = Symbol(
  'CATALOG_READ_REPOSITORY_PORT',
);
