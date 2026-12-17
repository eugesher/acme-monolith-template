import type { StaffUser } from '@acme-staff/common/entities';

export type IUserDisableUpdateQuery = Pick<StaffUser, 'id' | 'status'>;
