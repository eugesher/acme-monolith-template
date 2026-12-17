import type { StaffRole, StaffRolePermission } from '@acme-staff/common/entities';

export type IRoleCreateInsertQuery = Pick<StaffRole, 'name'>;

export type IRoleCreateRolePermissionInsertQuery = Pick<StaffRolePermission, 'roleId' | 'code'>;
