import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IAuthAccessRole {
  permissionCodes: readonly PermissionCodeEnum[];
}
