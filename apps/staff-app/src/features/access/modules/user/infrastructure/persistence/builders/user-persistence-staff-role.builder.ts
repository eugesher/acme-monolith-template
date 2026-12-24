import { SelectQueryBuilder } from 'typeorm';

import type { StaffRole } from '@acme-staff/common/entities';

export class UserPersistenceStaffRoleBuilder extends SelectQueryBuilder<StaffRole> {
  public forMany(roleIds: readonly string[]): this {
    this.select([`${this.alias}.id`, `${this.alias}.name`])
      .where(`${this.alias}.id IN (:...roleIds)`, { roleIds })
      .orderBy(`${this.alias}.id`, 'ASC');

    return this;
  }
}
