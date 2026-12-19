import type { StaffRole, StaffRolePermission } from '@acme-staff/common/entities';

import type { RoleCreateInsertOutcomeEnum } from '../enums/role-create-insert-outcome.enum';

export type IRoleCreateRecord = Pick<StaffRole, 'id' | 'name' | 'description' | 'createdAt'> & {
  rolePermissions: Pick<StaffRolePermission, 'code'>[];
};

export type IRoleCreateInsertRecord =
  | (Pick<StaffRole, 'id'> & { outcome: RoleCreateInsertOutcomeEnum.INSERTED })
  | { outcome: RoleCreateInsertOutcomeEnum.DUPLICATE };
