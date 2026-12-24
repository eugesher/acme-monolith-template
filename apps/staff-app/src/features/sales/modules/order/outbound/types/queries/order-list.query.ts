import type { Maybe } from '@acme-libs/toolkit';

export interface IOrderListQuery {
  limit: number;
  offset: number;
  orderIds: Maybe<string[]>;
}
