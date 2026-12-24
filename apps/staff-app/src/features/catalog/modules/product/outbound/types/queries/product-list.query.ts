import type { Maybe } from '@acme-libs/toolkit';

export interface IProductListQuery {
  limit: number;
  offset: number;
  productIds: Maybe<string[]>;
}
