import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IAuthGlobalCustomerView } from '../types';

export interface IAuthGlobalReadRepositoryPort {
  findActiveOne(customerId: string): Promise<Nullable<IAuthGlobalCustomerView>>;
}

export const AUTH_GLOBAL_READ_REPOSITORY_PORT: PortToken<IAuthGlobalReadRepositoryPort> = Symbol(
  'AUTH_GLOBAL_READ_REPOSITORY_PORT',
);
