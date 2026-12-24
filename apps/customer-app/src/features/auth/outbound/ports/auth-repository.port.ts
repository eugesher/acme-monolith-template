import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { CustomerAggregate, ICustomerCandidate } from '../../domain';

export interface IAuthRepositoryPort {
  findByEmail(email: string): Promise<Nullable<CustomerAggregate>>;
  insert(candidate: ICustomerCandidate): Promise<Nullable<CustomerAggregate>>;
}

export const AUTH_REPOSITORY_PORT: PortToken<IAuthRepositoryPort> = Symbol('AUTH_REPOSITORY_PORT');
