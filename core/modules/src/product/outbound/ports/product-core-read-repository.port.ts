import type { PortToken } from '@acme-libs/toolkit';

import type { IProductCoreFindSoldOutIdsQuery } from '../types';

export interface IProductCoreReadRepositoryPort {
  findSoldOutIds(query: IProductCoreFindSoldOutIdsQuery): Promise<string[]>;
}

export const PRODUCT_CORE_READ_REPOSITORY_PORT: PortToken<IProductCoreReadRepositoryPort> = Symbol(
  'PRODUCT_CORE_READ_REPOSITORY_PORT',
);
