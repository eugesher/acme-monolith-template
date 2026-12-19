import type { PermissionCodeEnum } from '@acme-libs/kernel';
import type { StaffRolePermission } from '@acme-staff/common/entities';

export type IRoleReassignPermissionsInsertQuery = Pick<StaffRolePermission, 'roleId'> & {
  codes: PermissionCodeEnum[];
};

export type IRoleReassignPermissionsDeleteQuery = Pick<StaffRolePermission, 'roleId'> & {
  codes: PermissionCodeEnum[];
};
