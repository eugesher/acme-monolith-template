import type { StaffRole } from '@acme-staff/common/entities';

export type IUserGetRolesRecord = Pick<StaffRole, 'id' | 'name'>;
