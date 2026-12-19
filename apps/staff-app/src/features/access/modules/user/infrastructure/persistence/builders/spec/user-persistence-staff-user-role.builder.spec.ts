import { DataSource, type SelectQueryBuilder } from 'typeorm';

import {
  StaffRole,
  StaffRolePermission,
  StaffUser,
  StaffUserRole,
} from '@acme-staff/common/entities';

import { UserPersistenceStaffUserRoleBuilder } from '../user-persistence-staff-user-role.builder';

describe('UserPersistenceStaffUserRoleBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<StaffUserRole>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [StaffUser, StaffUserRole, StaffRole, StaffRolePermission],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource.getRepository(StaffUserRole).createQueryBuilder(StaffUserRole.name);
  });

  describe('forUsers', () => {
    it('selects the role ids of the given users in user and role order', () => {
      const builder = new UserPersistenceStaffUserRoleBuilder(baseBuilder).forUsers(['3', '4']);

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffUserRole`.`userId` AS `StaffUserRole_userId`, `StaffUserRole`.`roleId` AS `StaffUserRole_roleId` FROM `staff_user_roles` `StaffUserRole` WHERE `StaffUserRole`.`userId` IN (?, ?) ORDER BY `StaffUserRole_userId` ASC, `StaffUserRole_roleId` ASC',
        ['3', '4'],
      ]);
    });
  });
});
