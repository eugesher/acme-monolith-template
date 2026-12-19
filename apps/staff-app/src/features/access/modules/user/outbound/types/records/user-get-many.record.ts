import type { StaffUser, StaffUserRole } from '@acme-staff/common/entities';

export type IUserGetManyRecord = [
  Pick<StaffUser, 'id' | 'email' | 'status' | 'createdAt' | 'updatedAt'>[],
  number,
];

export type IUserGetManyUserRoleRecord = Pick<StaffUserRole, 'userId' | 'roleId'>;
