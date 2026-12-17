import type { Nullable } from '@acme-libs/toolkit';

import type {
  IAuthGlobalIdentityFindSubjectCommand,
  IAuthGlobalIdentitySubjectView,
} from '../types';

export interface IAuthGlobalIdentityPort {
  findSubject(
    command: IAuthGlobalIdentityFindSubjectCommand,
  ): Promise<Nullable<IAuthGlobalIdentitySubjectView>>;
}

export const AUTH_GLOBAL_IDENTITY_PORT = Symbol('AUTH_GLOBAL_IDENTITY_PORT');
