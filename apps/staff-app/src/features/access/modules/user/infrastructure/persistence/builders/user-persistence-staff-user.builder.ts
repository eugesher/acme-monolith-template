import { SelectQueryBuilder } from 'typeorm';

import { StaffUserRole, type StaffUser } from '@acme-staff/common/entities';

import type { IUserGetManyListQuery } from '../../../outbound';

export class UserPersistenceStaffUserBuilder extends SelectQueryBuilder<StaffUser> {
  private readonly staffUserRoleAlias = StaffUserRole.name;

  public forOne(userId: string): this {
    this.selectUser().joinUserRoles().whereId(userId);

    return this;
  }

  public forList(query: IUserGetManyListQuery): this {
    const { limit, offset } = query;

    this.selectUser().orderBy(`${this.alias}.id`, 'DESC').skip(offset).take(limit);

    return this;
  }

  public forLockOne(userId: string): this {
    this.forOne(userId).setLock('pessimistic_write');

    return this;
  }

  private selectUser(): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.email`,
      `${this.alias}.status`,
      `${this.alias}.createdAt`,
      `${this.alias}.updatedAt`,
    ]);

    return this;
  }

  private joinUserRoles(): this {
    this.leftJoin(`${this.alias}.userRoles`, this.staffUserRoleAlias)
      .addSelect([`${this.staffUserRoleAlias}.userId`, `${this.staffUserRoleAlias}.roleId`])
      .addOrderBy(`${this.staffUserRoleAlias}.roleId`, 'ASC');

    return this;
  }

  private whereId(userId: string): this {
    this.andWhere(`${this.alias}.id = :userId`, { userId });

    return this;
  }
}
