import type { IUserRoleSnapshot, UserReassignRolesModel } from '../../../domain';

export interface IUserReassignRolesWriteView {
  user: UserReassignRolesModel;
  roles: readonly IUserRoleSnapshot[];
  isChanged: boolean;
}
