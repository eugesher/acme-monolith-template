import { SelectQueryBuilder } from 'typeorm';

import type { StaffUser } from '@acme-staff/common/entities';

export class UserPersistenceStaffUserBuilder extends SelectQueryBuilder<StaffUser> {
  public forLockOne(id: string): this {
    this.select([`${this.alias}.id`])
      .where(`${this.alias}.id = :id`, { id })
      .setLock('pessimistic_write');

    return this;
  }
}
