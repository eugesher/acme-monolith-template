import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IAuthCommonSubjectSnapshot {
  readonly id: string;
  readonly email: string;
  readonly roles: readonly { readonly id: string; readonly name: string }[];
  readonly permissionCodes: readonly PermissionCodeEnum[];
}
