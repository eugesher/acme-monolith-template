import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IOrderListQuery, IOrderSummaryView, IOrderView } from '../types';

export interface IOrderReadRepositoryPort {
  list(query: IOrderListQuery): Promise<[IOrderSummaryView[], number]>;
  findOne(orderId: string): Promise<Nullable<IOrderView>>;
  lockOne(orderId: string): Promise<boolean>;
}

export const ORDER_READ_REPOSITORY_PORT: PortToken<IOrderReadRepositoryPort> = Symbol(
  'ORDER_READ_REPOSITORY_PORT',
);
