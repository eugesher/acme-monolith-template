import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IAuthGlobalFindCurrentUserView {
  id: string;
  email: string;
  permissionCodes: readonly PermissionCodeEnum[];
}
