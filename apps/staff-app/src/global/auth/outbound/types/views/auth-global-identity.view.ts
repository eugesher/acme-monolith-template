import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IAuthGlobalIdentitySubjectView {
  id: string;
  email: string;
  permissionCodes: readonly PermissionCodeEnum[];
}
