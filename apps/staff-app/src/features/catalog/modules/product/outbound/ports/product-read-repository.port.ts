import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IProductListQuery, IProductView } from '../types';

export interface IProductReadRepositoryPort {
  list(query: IProductListQuery): Promise<[IProductView[], number]>;
  findOne(productId: string): Promise<Nullable<IProductView>>;
  lockOne(productId: string): Promise<boolean>;
}

export const PRODUCT_READ_REPOSITORY_PORT: PortToken<IProductReadRepositoryPort> = Symbol(
  'PRODUCT_READ_REPOSITORY_PORT',
);
