import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IAuthCommonLockAccessRepositoryPort {
  lockByCode(code: PermissionCodeEnum): Promise<void>;
}

export const AUTH_COMMON_LOCK_ACCESS_REPOSITORY_PORT = Symbol(
  'AUTH_COMMON_LOCK_ACCESS_REPOSITORY_PORT',
);
