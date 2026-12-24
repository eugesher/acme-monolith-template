import type { PortToken } from '@acme-libs/toolkit';

import type { IUserIdentityAssertManagesCommand } from '../types';

export interface IUserIdentityPort {
  assertManages(command: IUserIdentityAssertManagesCommand): Promise<void>;
}

export const USER_IDENTITY_PORT: PortToken<IUserIdentityPort> = Symbol('USER_IDENTITY_PORT');
