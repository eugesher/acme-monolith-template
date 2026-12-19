import type { StaffRole, StaffRolePermission, StaffUser } from '@acme-staff/common/entities';

export type IAuthCommonLockSubjectStaffUserRecord = Pick<StaffUser, 'id' | 'email'> & {
  userRoles: {
    role: Pick<StaffRole, 'id' | 'name'> & {
      rolePermissions: Pick<StaffRolePermission, 'code'>[];
    };
  }[];
};
