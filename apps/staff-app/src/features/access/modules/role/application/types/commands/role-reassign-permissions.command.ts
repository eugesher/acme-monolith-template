import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRoleReassignPermissionsCommand {
  roleId: string;
  permissionCodes: PermissionCodeEnum[];
  actorId: string;
}
