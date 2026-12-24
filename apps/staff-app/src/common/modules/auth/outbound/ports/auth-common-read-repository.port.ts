import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IAuthCommonUserView } from '../types';

export interface IAuthCommonReadRepositoryPort {
  findActiveOne(userId: string): Promise<Nullable<IAuthCommonUserView>>;
  lockActiveOne(userId: string): Promise<Nullable<IAuthCommonUserView>>;
}

export const AUTH_COMMON_READ_REPOSITORY_PORT: PortToken<IAuthCommonReadRepositoryPort> = Symbol(
  'AUTH_COMMON_READ_REPOSITORY_PORT',
);
