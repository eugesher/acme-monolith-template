import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IAuthIdentityFindIdentityCommand, IAuthIdentityView } from '../types';

export interface IAuthIdentityPort {
  findIdentity(command: IAuthIdentityFindIdentityCommand): Promise<Nullable<IAuthIdentityView>>;
}

export const AUTH_IDENTITY_PORT: PortToken<IAuthIdentityPort> = Symbol('AUTH_IDENTITY_PORT');
