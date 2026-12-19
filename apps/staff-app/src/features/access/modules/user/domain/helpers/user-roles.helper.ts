import { UserRoleNotFoundException } from '../errors';
import type { IUserRole, IUserRoleReconstitute, IUserRoleSnapshot } from '../types';

export class UserRolesHelper {
  public static assertRoles(roleIds: readonly string[], roles: readonly IUserRole[]): void {
    const knownRoleIds = new Set(roles.map((role) => role.id));
    const distinctRoleIds = [...new Set(roleIds)];
    const missingRoleIds = distinctRoleIds.filter((roleId) => !knownRoleIds.has(roleId));

    if (missingRoleIds.length > 0) {
      throw new UserRoleNotFoundException(missingRoleIds);
    }
  }

  public static toSnapshots(roles: readonly IUserRoleReconstitute[]): IUserRoleSnapshot[] {
    return roles.map((role) => ({ id: role.id, name: role.name }));
  }
}
