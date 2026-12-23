import type { PortToken } from '@acme-libs/toolkit';

import type { IOrderCandidate, OrderAggregate } from '../../domain';

export interface IOrderRepositoryPort {
  insert(candidate: IOrderCandidate): Promise<OrderAggregate>;
}

export const ORDER_REPOSITORY_PORT: PortToken<IOrderRepositoryPort> =
  Symbol('ORDER_REPOSITORY_PORT');
