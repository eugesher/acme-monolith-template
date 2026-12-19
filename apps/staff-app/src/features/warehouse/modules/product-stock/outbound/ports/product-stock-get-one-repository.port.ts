import type { Nullable } from '@acme-libs/toolkit';

import type { IProductStockGetOneProductRecord } from '../types';

export interface IProductStockGetOneRepositoryPort {
  findOne(productId: string): Promise<Nullable<IProductStockGetOneProductRecord>>;
  sumOnHand(productId: string): Promise<number>;
}

export const PRODUCT_STOCK_GET_ONE_REPOSITORY_PORT = Symbol(
  'PRODUCT_STOCK_GET_ONE_REPOSITORY_PORT',
);
