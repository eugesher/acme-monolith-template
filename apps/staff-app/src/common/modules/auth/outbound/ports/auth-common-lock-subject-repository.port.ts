import type { Nullable } from '@acme-libs/toolkit';

import type { IAuthCommonLockSubjectStaffUserRecord } from '../types';

export interface IAuthCommonLockSubjectRepositoryPort {
  lockActiveOne(id: string): Promise<Nullable<IAuthCommonLockSubjectStaffUserRecord>>;
}

export const AUTH_COMMON_LOCK_SUBJECT_REPOSITORY_PORT = Symbol(
  'AUTH_COMMON_LOCK_SUBJECT_REPOSITORY_PORT',
);
