import type { StaffUser, StaffUserRole } from '@acme-staff/common/entities';

export type IUserRegisterInsertQuery = Pick<StaffUser, 'email' | 'passwordHash' | 'status'>;

export type IUserRegisterUserRoleInsertQuery = Pick<StaffUserRole, 'userId' | 'roleId'>;
