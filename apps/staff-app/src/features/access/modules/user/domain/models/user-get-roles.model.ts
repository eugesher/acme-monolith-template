import { UserRolesHelper } from '../helpers/user-roles.helper';
import type { IUserRoleReconstitute, IUserRoleSnapshot } from '../types';

export class UserGetRolesModel {
  public static toViewData(roles: readonly IUserRoleReconstitute[]): IUserRoleSnapshot[] {
    return UserRolesHelper.toSnapshots(roles);
  }
}
