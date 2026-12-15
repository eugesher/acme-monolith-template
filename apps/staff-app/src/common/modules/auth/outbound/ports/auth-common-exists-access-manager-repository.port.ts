import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IAuthCommonExistsAccessManagerRepositoryPort {
  existsActiveByPermission(code: PermissionCodeEnum): Promise<boolean>;
}

export const AUTH_COMMON_EXISTS_ACCESS_MANAGER_REPOSITORY_PORT = Symbol(
  'AUTH_COMMON_EXISTS_ACCESS_MANAGER_REPOSITORY_PORT',
);
