import type { StaffUser, StaffUserRole } from '@acme-staff/common/entities';

export type IUserAccessRecord = Pick<
  StaffUser,
  'id' | 'email' | 'status' | 'createdAt' | 'updatedAt'
> & {
  userRoles: Pick<StaffUserRole, 'roleId'>[];
};
