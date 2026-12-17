import type { Nullable } from '@acme-libs/toolkit';

import type {
  IAuthCommonFindSubjectCommand,
  IAuthCommonLockSubjectCommand,
  IAuthCommonSubjectView,
} from '../types';

export interface IAuthCommonPort {
  findSubject(command: IAuthCommonFindSubjectCommand): Promise<Nullable<IAuthCommonSubjectView>>;
  lockSubject(command: IAuthCommonLockSubjectCommand): Promise<Nullable<IAuthCommonSubjectView>>;
}

export const AUTH_COMMON_PORT = Symbol('AUTH_COMMON_PORT');
