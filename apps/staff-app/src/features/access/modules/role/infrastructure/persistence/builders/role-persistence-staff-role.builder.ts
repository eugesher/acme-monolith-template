import { SelectQueryBuilder } from 'typeorm';

import { StaffRolePermission, type StaffRole } from '@acme-staff/common/entities';

export class RolePersistenceStaffRoleBuilder extends SelectQueryBuilder<StaffRole> {
  private readonly staffRolePermissionAlias = StaffRolePermission.name;

  public forOne(roleId: string): this {
    this.selectRole().joinRolePermissions().whereId(roleId);

    return this;
  }

  public forList(): this {
    this.selectRole().joinRolePermissions().orderBy(`${this.alias}.id`, 'ASC');

    return this;
  }

  public forLockOne(roleId: string): this {
    this.forOne(roleId).setLock('pessimistic_write');

    return this;
  }

  private selectRole(): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.name`,
      `${this.alias}.description`,
      `${this.alias}.createdAt`,
    ]);

    return this;
  }

  private joinRolePermissions(): this {
    this.leftJoin(`${this.alias}.rolePermissions`, this.staffRolePermissionAlias).addSelect([
      `${this.staffRolePermissionAlias}.roleId`,
      `${this.staffRolePermissionAlias}.code`,
    ]);

    return this;
  }

  private whereId(roleId: string): this {
    this.andWhere(`${this.alias}.id = :roleId`, { roleId });

    return this;
  }
}
