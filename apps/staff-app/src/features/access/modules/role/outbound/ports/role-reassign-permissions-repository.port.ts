import type { Nullable } from '@acme-libs/toolkit';

import type {
  IRoleReassignPermissionsDeleteQuery,
  IRoleReassignPermissionsInsertQuery,
  IRoleReassignPermissionsRecord,
} from '../types';

export interface IRoleReassignPermissionsRepositoryPort {
  lockOne(roleId: string): Promise<Nullable<IRoleReassignPermissionsRecord>>;
  insertRolePermissions(query: IRoleReassignPermissionsInsertQuery): Promise<void>;
  deleteRolePermissions(query: IRoleReassignPermissionsDeleteQuery): Promise<void>;
}

export const ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT = Symbol(
  'ROLE_REASSIGN_PERMISSIONS_REPOSITORY_PORT',
);
