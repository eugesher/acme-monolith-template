import type {
  IRoleCreateInsertQuery,
  IRoleCreateInsertRecord,
  IRoleCreateRecord,
  IRoleCreateRolePermissionInsertQuery,
} from '../types';

export interface IRoleCreateRepositoryPort {
  insert(query: IRoleCreateInsertQuery): Promise<IRoleCreateInsertRecord>;
  insertRolePermissions(queries: IRoleCreateRolePermissionInsertQuery[]): Promise<void>;
  findInserted(roleId: string): Promise<IRoleCreateRecord>;
}

export const ROLE_CREATE_REPOSITORY_PORT = Symbol('ROLE_CREATE_REPOSITORY_PORT');
