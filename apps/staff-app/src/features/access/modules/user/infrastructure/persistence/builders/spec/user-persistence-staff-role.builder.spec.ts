import { DataSource, type SelectQueryBuilder } from 'typeorm';

import {
  StaffRole,
  StaffRolePermission,
  StaffUser,
  StaffUserRole,
} from '@acme-staff/common/entities';

import { UserPersistenceStaffRoleBuilder } from '../user-persistence-staff-role.builder';

describe('UserPersistenceStaffRoleBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<StaffRole>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [StaffRole, StaffRolePermission, StaffUser, StaffUserRole],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource.getRepository(StaffRole).createQueryBuilder(StaffRole.name);
  });

  describe('forMany', () => {
    it('selects the ids and names of the roles with the given ids in id order', () => {
      const builder = new UserPersistenceStaffRoleBuilder(baseBuilder).forMany(['2', '3']);

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffRole`.`id` AS `StaffRole_id`, `StaffRole`.`name` AS `StaffRole_name` FROM `staff_role` `StaffRole` WHERE `StaffRole`.`id` IN (?, ?) ORDER BY `StaffRole_id` ASC',
        ['2', '3'],
      ]);
    });
  });

  describe('forUser', () => {
    it('selects the ids and names of the roles of the user in id order', () => {
      const builder = new UserPersistenceStaffRoleBuilder(baseBuilder).forUser('4');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffRole`.`id` AS `StaffRole_id`, `StaffRole`.`name` AS `StaffRole_name` FROM `staff_role` `StaffRole` INNER JOIN `staff_user_roles` `StaffUserRole` ON `StaffUserRole`.`roleId` = `StaffRole`.`id` AND `StaffUserRole`.`userId` = ? ORDER BY `StaffRole_id` ASC',
        ['4'],
      ]);
    });
  });
});
