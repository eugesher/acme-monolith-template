import { UserAggregate } from '../aggregates/user.aggregate';
import { UserRolesHelper } from '../helpers/user-roles.helper';
import type {
  IUserReassignRolesChanges,
  IUserReassignRolesLoggerPayload,
  IUserReconstitute,
  IUserRole,
  IUserRoleReconstitute,
  IUserRoleSnapshot,
} from '../types';

export class UserReassignRolesModel extends UserAggregate {
  public static assertRoles(roleIds: readonly string[], roles: readonly IUserRole[]): void {
    UserRolesHelper.assertRoles(roleIds, roles);
  }

  public static toRoleSnapshots(roles: readonly IUserRoleReconstitute[]): IUserRoleSnapshot[] {
    return UserRolesHelper.toSnapshots(roles);
  }

  public static reconstitute(this: void, record: IUserReconstitute): UserReassignRolesModel {
    return new UserReassignRolesModel(record);
  }

  public reassignRoles(roles: readonly IUserRole[]): IUserReassignRolesChanges {
    const userId = this.id;
    const currentRoleIds = new Set(this.roleIds);
    const nextRoleIds = new Set(roles.map((role) => role.id));
    const linkRoleIds = [...nextRoleIds].filter((roleId) => !currentRoleIds.has(roleId));
    const unlinkRoleIds = [...currentRoleIds].filter((roleId) => !nextRoleIds.has(roleId));

    this.roleIds = [...nextRoleIds];

    return {
      isChanged: linkRoleIds.length > 0 || unlinkRoleIds.length > 0,
      link: { userId, roleIds: linkRoleIds },
      unlink: { userId, roleIds: unlinkRoleIds },
    };
  }

  public override toLoggerPayload(): IUserReassignRolesLoggerPayload {
    const userRoles = this.roleIds.map((roleId) => ({ roleId }));

    return { id: this.id, userRoles };
  }
}
