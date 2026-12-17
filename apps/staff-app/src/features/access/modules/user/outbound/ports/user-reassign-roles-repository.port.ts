import type { Nullable } from '@acme-libs/toolkit';

import type {
  IUserReassignRolesStaffRoleRecord,
  IUserReassignRolesStaffUserRecord,
  IUserReassignRolesStaffUserRoleDeleteQuery,
  IUserReassignRolesStaffUserRoleInsertQuery,
} from '../types';

export interface IUserReassignRolesRepositoryPort {
  lockUser(id: string): Promise<Nullable<IUserReassignRolesStaffUserRecord>>;
  findMany(ids: readonly string[]): Promise<IUserReassignRolesStaffRoleRecord[]>;
  deleteUserRolesExcept(query: IUserReassignRolesStaffUserRoleDeleteQuery): Promise<void>;
  insertUserRolesIgnore(queries: IUserReassignRolesStaffUserRoleInsertQuery[]): Promise<void>;
}

export const USER_REASSIGN_ROLES_REPOSITORY_PORT = Symbol('USER_REASSIGN_ROLES_REPOSITORY_PORT');
