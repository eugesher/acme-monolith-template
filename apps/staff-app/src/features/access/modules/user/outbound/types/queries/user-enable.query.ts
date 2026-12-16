import type { StaffUser } from '@acme-staff/common/entities';

export type IUserEnableStaffUserUpdateQuery = Pick<StaffUser, 'id' | 'status'>;
