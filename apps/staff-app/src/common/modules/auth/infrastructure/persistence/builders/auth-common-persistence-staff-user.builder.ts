import { SelectQueryBuilder } from 'typeorm';

import { UserStatusEnum, type PermissionCodeEnum } from '@acme-libs/kernel';
import {
  StaffRole,
  StaffRolePermission,
  StaffUserRole,
  type StaffUser,
} from '@acme-staff/common/entities';

export class AuthCommonPersistenceStaffUserBuilder extends SelectQueryBuilder<StaffUser> {
  private readonly staffUserRoleAlias = StaffUserRole.name;
  private readonly staffRoleAlias = StaffRole.name;
  private readonly staffRolePermissionAlias = StaffRolePermission.name;

  public forActiveOne(id: string): this {
    this.select([`${this.alias}.id`, `${this.alias}.email`])
      .leftJoin(`${this.alias}.userRoles`, this.staffUserRoleAlias)
      .addSelect([`${this.staffUserRoleAlias}.userId`, `${this.staffUserRoleAlias}.roleId`])
      .leftJoin(`${this.staffUserRoleAlias}.role`, this.staffRoleAlias)
      .addSelect([`${this.staffRoleAlias}.id`, `${this.staffRoleAlias}.name`])
      .leftJoin(`${this.staffRoleAlias}.rolePermissions`, this.staffRolePermissionAlias)
      .addSelect([
        `${this.staffRolePermissionAlias}.roleId`,
        `${this.staffRolePermissionAlias}.code`,
      ])
      .where(`${this.alias}.id = :id`, { id })
      .andWhere(`${this.alias}.status = :status`, { status: UserStatusEnum.ACTIVE });

    return this;
  }

  public forActivePermission(code: PermissionCodeEnum): this {
    this.select([`${this.alias}.id`])
      .innerJoin(`${this.alias}.userRoles`, this.staffUserRoleAlias)
      .innerJoin(`${this.staffUserRoleAlias}.role`, this.staffRoleAlias)
      .innerJoin(`${this.staffRoleAlias}.rolePermissions`, this.staffRolePermissionAlias)
      .where(`${this.alias}.status = :status`, { status: UserStatusEnum.ACTIVE })
      .andWhere(`${this.staffRolePermissionAlias}.code = :code`, { code });

    return this;
  }
}
