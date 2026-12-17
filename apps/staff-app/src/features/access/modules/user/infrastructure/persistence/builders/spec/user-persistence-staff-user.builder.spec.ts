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

  describe('forLockOne', () => {
    it('selects the user by id under an exclusive lock', () => {
      const builder = new UserPersistenceStaffUserBuilder(baseBuilder).forLockOne('4');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffUser`.`id` AS `StaffUser_id` FROM `staff_user` `StaffUser` WHERE `StaffUser`.`id` = ? FOR UPDATE',
        ['4'],
      ]);
    });
  });
});
