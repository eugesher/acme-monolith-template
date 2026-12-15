import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { PermissionCodeEnum } from '@acme-libs/kernel';
import { StaffRole, StaffRolePermission } from '@acme-staff/common/entities';

import { AuthCommonPersistenceStaffRolePermissionBuilder } from '../auth-common-persistence-staff-role-permission.builder';

describe('AuthCommonPersistenceStaffRolePermissionBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<StaffRolePermission>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [StaffRole, StaffRolePermission],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource
      .getRepository(StaffRolePermission)
      .createQueryBuilder(StaffRolePermission.name);
  });

  describe('forLockCode', () => {
    it('locks every grant of the permission in role order', () => {
      const builder = new AuthCommonPersistenceStaffRolePermissionBuilder(baseBuilder).forLockCode(
        PermissionCodeEnum.ACCESS_MANAGE,
      );

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffRolePermission`.`roleId` AS `StaffRolePermission_roleId`, `StaffRolePermission`.`code` AS `StaffRolePermission_code` FROM `staff_role_permissions` `StaffRolePermission` WHERE `StaffRolePermission`.`code` = ? ORDER BY `StaffRolePermission_roleId` ASC FOR UPDATE',
        ['access:manage'],
      ]);
    });
  });
});
