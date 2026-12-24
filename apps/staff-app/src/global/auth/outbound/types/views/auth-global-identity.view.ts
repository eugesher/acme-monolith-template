import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IAuthGlobalIdentityView {
  id: string;
  email: string;
  permissionCodes: readonly PermissionCodeEnum[];
}
