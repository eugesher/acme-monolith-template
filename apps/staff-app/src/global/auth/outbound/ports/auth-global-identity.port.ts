import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IAuthGlobalIdentityFindIdentityCommand, IAuthGlobalIdentityView } from '../types';

export interface IAuthGlobalIdentityPort {
  findIdentity(
    command: IAuthGlobalIdentityFindIdentityCommand,
  ): Promise<Nullable<IAuthGlobalIdentityView>>;
}

export const AUTH_GLOBAL_IDENTITY_PORT: PortToken<IAuthGlobalIdentityPort> = Symbol(
  'AUTH_GLOBAL_IDENTITY_PORT',
);
