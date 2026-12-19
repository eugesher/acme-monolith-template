import type { StaffRole, StaffRolePermission } from '@acme-staff/common/entities';

export type IRoleReassignPermissionsRecord = Pick<
  StaffRole,
  'id' | 'name' | 'description' | 'createdAt'
> & {
  rolePermissions: Pick<StaffRolePermission, 'code'>[];
};
