import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IAuthUserCredentialsView } from '../types';

export interface IAuthReadRepositoryPort {
  findCredentials(email: string): Promise<Nullable<IAuthUserCredentialsView>>;
}

export const AUTH_READ_REPOSITORY_PORT: PortToken<IAuthReadRepositoryPort> = Symbol(
  'AUTH_READ_REPOSITORY_PORT',
);
