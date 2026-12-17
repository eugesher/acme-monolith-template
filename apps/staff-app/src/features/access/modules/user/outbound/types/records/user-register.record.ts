import type { StaffRole, StaffUser, StaffUserRole } from '@acme-staff/common/entities';

import type { UserRegisterInsertOutcomeEnum } from '../enums/user-register-insert-outcome.enum';

export type IUserRegisterRecord = Pick<StaffUser, 'id' | 'email' | 'status'> & {
  userRoles: Pick<StaffUserRole, 'roleId'>[];
};

export type IUserRegisterRoleRecord = Pick<StaffRole, 'id'>;

export type IUserRegisterInsertRecord =
  | (Pick<StaffUser, 'id'> & { outcome: UserRegisterInsertOutcomeEnum.INSERTED })
  | { outcome: UserRegisterInsertOutcomeEnum.DUPLICATE };
