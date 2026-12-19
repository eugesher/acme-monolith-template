import { SelectQueryBuilder } from 'typeorm';

import { StaffUserRole, type StaffRole } from '@acme-staff/common/entities';

export class UserPersistenceStaffRoleBuilder extends SelectQueryBuilder<StaffRole> {
  private readonly staffUserRoleAlias = StaffUserRole.name;

  public forMany(roleIds: readonly string[]): this {
    this.selectRole()
      .where(`${this.alias}.id IN (:...roleIds)`, { roleIds })
      .orderBy(`${this.alias}.id`, 'ASC');

    return this;
  }

  public forUser(userId: string): this {
    this.selectRole()
      .innerJoin(
        StaffUserRole,
        this.staffUserRoleAlias,
        `${this.staffUserRoleAlias}.roleId = ${this.alias}.id AND ${this.staffUserRoleAlias}.userId = :userId`,
        { userId },
      )
      .orderBy(`${this.alias}.id`, 'ASC');

    return this;
  }

  private selectRole(): this {
    this.select([`${this.alias}.id`, `${this.alias}.name`]);

    return this;
  }
}
