import { SelectQueryBuilder } from 'typeorm';

import type { PermissionCodeEnum } from '@acme-libs/kernel';
import type { StaffRolePermission } from '@acme-staff/common/entities';

export class AuthCommonPersistenceStaffRolePermissionBuilder extends SelectQueryBuilder<StaffRolePermission> {
  public forLockCode(code: PermissionCodeEnum): this {
    this.select([`${this.alias}.roleId`, `${this.alias}.code`])
      .where(`${this.alias}.code = :code`, { code })
      .orderBy(`${this.alias}.roleId`, 'ASC')
      .setLock('pessimistic_write');

    return this;
  }
}
