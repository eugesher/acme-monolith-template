import { DataSource, type SelectQueryBuilder } from 'typeorm';

import {
  StaffRole,
  StaffRolePermission,
  StaffUser,
  StaffUserRole,
} from '@acme-staff/common/entities';

import { AuthPersistenceStaffUserBuilder } from '../auth-persistence-staff-user.builder';

describe('AuthPersistenceStaffUserBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<StaffUser>;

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
    baseBuilder = dataSource.getRepository(StaffUser).createQueryBuilder(StaffUser.name);
  });

  describe('forEmail', () => {
    it('selects the id and the password hash of the user with the email', () => {
      const builder = new AuthPersistenceStaffUserBuilder(baseBuilder).forEmail(
        'admin@example.com',
      );

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `StaffUser`.`id` AS `StaffUser_id`, `StaffUser`.`passwordHash` AS `StaffUser_passwordHash` FROM `staff_user` `StaffUser` WHERE `StaffUser`.`email` = ?',
        ['admin@example.com'],
      ]);
    });
  });
});
