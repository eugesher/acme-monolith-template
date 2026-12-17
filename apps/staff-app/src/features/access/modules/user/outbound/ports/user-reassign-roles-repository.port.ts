import type {
  IUserReassignRolesDeleteQuery,
  IUserReassignRolesInsertQuery,
  IUserReassignRolesRoleRecord,
} from '../types';

export interface IUserReassignRolesRepositoryPort {
  findRoles(roleIds: readonly string[]): Promise<IUserReassignRolesRoleRecord[]>;
  insertUserRoles(query: IUserReassignRolesInsertQuery): Promise<void>;
  deleteUserRoles(query: IUserReassignRolesDeleteQuery): Promise<void>;
}

export const USER_REASSIGN_ROLES_REPOSITORY_PORT = Symbol('USER_REASSIGN_ROLES_REPOSITORY_PORT');
