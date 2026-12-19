import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IAuthCommonSubjectView {
  id: string;
  email: string;
  roles: readonly { id: string; name: string }[];
  permissionCodes: readonly PermissionCodeEnum[];
}
