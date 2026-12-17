import type { StaffUserRole } from '@acme-staff/common/entities';

export type IUserReassignRolesInsertQuery = Pick<StaffUserRole, 'userId'> & {
  roleIds: string[];
};

export type IUserReassignRolesDeleteQuery = Pick<StaffUserRole, 'userId'> & {
  roleIds: string[];
};
