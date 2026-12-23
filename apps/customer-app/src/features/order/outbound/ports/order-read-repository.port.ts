import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IOrderFindOneQuery, IOrderListQuery, IOrderSummaryView, IOrderView } from '../types';

export interface IOrderReadRepositoryPort {
  list(query: IOrderListQuery): Promise<[IOrderSummaryView[], number]>;
  findOne(query: IOrderFindOneQuery): Promise<Nullable<IOrderView>>;
}

export const ORDER_READ_REPOSITORY_PORT: PortToken<IOrderReadRepositoryPort> = Symbol(
  'ORDER_READ_REPOSITORY_PORT',
);
