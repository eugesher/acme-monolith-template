import type { StaffRole } from '@acme-staff/common/entities';

export type IUserReassignRolesRoleRecord = Pick<StaffRole, 'id' | 'name'>;
