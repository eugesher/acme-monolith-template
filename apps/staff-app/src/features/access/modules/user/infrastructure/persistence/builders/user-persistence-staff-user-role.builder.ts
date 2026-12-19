import { SelectQueryBuilder } from 'typeorm';

import type { StaffUserRole } from '@acme-staff/common/entities';

export class UserPersistenceStaffUserRoleBuilder extends SelectQueryBuilder<StaffUserRole> {
  public forUsers(userIds: readonly string[]): this {
    this.select([`${this.alias}.userId`, `${this.alias}.roleId`])
      .where(`${this.alias}.userId IN (:...userIds)`, { userIds })
      .orderBy(`${this.alias}.userId`, 'ASC')
      .addOrderBy(`${this.alias}.roleId`, 'ASC');

    return this;
  }
}
