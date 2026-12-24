import type { PortToken } from '@acme-libs/toolkit';

import type { IRoleIdentityAssertManagesCommand } from '../types';

export interface IRoleIdentityPort {
  assertManages(command: IRoleIdentityAssertManagesCommand): Promise<void>;
}

export const ROLE_IDENTITY_PORT: PortToken<IRoleIdentityPort> = Symbol('ROLE_IDENTITY_PORT');
