import type { StaffRole, StaffUser } from '@acme-staff/common/entities';

export type IUserReassignRolesStaffRoleRecord = Pick<StaffRole, 'id'>;

export type IUserReassignRolesStaffUserRecord = Pick<StaffUser, 'id'>;
