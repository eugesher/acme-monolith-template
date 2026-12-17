import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IAuthCommonSubjectView {
  id: string;
  email: string;
  roles: readonly string[];
  permissionCodes: readonly PermissionCodeEnum[];
}
