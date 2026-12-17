import { DataSource, type SelectQueryBuilder } from 'typeorm';

import {
  StaffRole,
  StaffRolePermission,
  StaffUser,
  StaffUserRole,
} from '@acme-staff/common/entities';

import { UserPersistenceStaffUserBuilder } from '../user-persistence-staff-user.builder';

describe('UserPersistenceStaffUserBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<StaffUser>;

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
    baseBuilder = dataSource.getRepository(StaffUser).createQueryBuilder(StaffUser.name);
  });

  describe('forOne', () => {
    it('selects the user with its roles by id in role order', () => {
      const builder = new UserPersistenceStaffUserBuilder(baseBuilder).forOne('4');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffUser`.`id` AS `StaffUser_id`, `StaffUser`.`email` AS `StaffUser_email`, `StaffUser`.`status` AS `StaffUser_status`, `StaffUserRole`.`userId` AS `StaffUserRole_userId`, `StaffUserRole`.`roleId` AS `StaffUserRole_roleId` FROM `staff_user` `StaffUser` LEFT JOIN `staff_user_roles` `StaffUserRole` ON `StaffUserRole`.`user_id`=`StaffUser`.`id` WHERE `StaffUser`.`id` = ? ORDER BY `StaffUserRole_roleId` ASC',
        ['4'],
      ]);
    });
  });

  describe('forLockOne', () => {
    it('selects the user with its roles by id under an exclusive lock', () => {
      const builder = new UserPersistenceStaffUserBuilder(baseBuilder).forLockOne('4');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffUser`.`id` AS `StaffUser_id`, `StaffUser`.`email` AS `StaffUser_email`, `StaffUser`.`status` AS `StaffUser_status`, `StaffUserRole`.`userId` AS `StaffUserRole_userId`, `StaffUserRole`.`roleId` AS `StaffUserRole_roleId` FROM `staff_user` `StaffUser` LEFT JOIN `staff_user_roles` `StaffUserRole` ON `StaffUserRole`.`user_id`=`StaffUser`.`id` WHERE `StaffUser`.`id` = ? ORDER BY `StaffUserRole_roleId` ASC FOR UPDATE',
        ['4'],
      ]);
    });
  });
});
