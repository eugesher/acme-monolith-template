import type { PermissionCodeEnum } from '@acme-libs/kernel';

import { RoleAggregate } from '../aggregates/role.aggregate';
import type {
  IRoleReassignPermissionsChanges,
  IRoleReassignPermissionsLoggerPayload,
  IRoleReconstitute,
} from '../types';

export class RoleReassignPermissionsModel extends RoleAggregate {
  public static reconstitute(this: void, record: IRoleReconstitute): RoleReassignPermissionsModel {
    return new RoleReassignPermissionsModel(record);
  }

  public reassignPermissions(
    permissionCodes: readonly PermissionCodeEnum[],
  ): IRoleReassignPermissionsChanges {
    const roleId = this.id;
    const currentCodes = new Set(this.permissionCodes);
    const nextCodes = new Set(permissionCodes);
    const linkCodes = [...nextCodes].filter((code) => !currentCodes.has(code));
    const unlinkCodes = [...currentCodes].filter((code) => !nextCodes.has(code));

    this.permissionCodes = [...nextCodes].sort();

    return {
      isChanged: linkCodes.length > 0 || unlinkCodes.length > 0,
      link: { roleId, codes: linkCodes },
      unlink: { roleId, codes: unlinkCodes },
    };
  }

  public toLoggerPayload(): IRoleReassignPermissionsLoggerPayload {
    const rolePermissions = this.permissionCodes.map((code) => ({ code }));

    return { id: this.id, rolePermissions };
  }
}
