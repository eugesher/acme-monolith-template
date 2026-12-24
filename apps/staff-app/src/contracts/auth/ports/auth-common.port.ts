import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type {
  IAuthCommonAssertManagesCommand,
  IAuthCommonFindIdentityCommand,
  IAuthCommonIdentityView,
} from '../types';

export interface IAuthCommonPort {
  assertManages(command: IAuthCommonAssertManagesCommand): Promise<void>;
  findIdentity(command: IAuthCommonFindIdentityCommand): Promise<Nullable<IAuthCommonIdentityView>>;
}

export const AUTH_COMMON_PORT: PortToken<IAuthCommonPort> = Symbol('AUTH_COMMON_PORT');
