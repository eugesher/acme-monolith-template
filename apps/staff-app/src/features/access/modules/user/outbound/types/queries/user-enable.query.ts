import type { StaffUser } from '@acme-staff/common/entities';

export type IUserEnableUpdateQuery = Pick<StaffUser, 'id' | 'status'>;
