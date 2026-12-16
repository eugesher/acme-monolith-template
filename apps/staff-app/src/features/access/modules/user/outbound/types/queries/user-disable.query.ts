import type { StaffUser } from '@acme-staff/common/entities';

export type IUserDisableStaffUserUpdateQuery = Pick<StaffUser, 'id' | 'status'>;
