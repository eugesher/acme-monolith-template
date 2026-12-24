import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { Customer } from '@acme-core/entities';

import { AuthPersistenceCustomerBuilder } from '../auth-persistence-customer.builder';

describe('AuthPersistenceCustomerBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<Customer>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [Customer],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource.getRepository(Customer).createQueryBuilder(Customer.name);
  });

  describe('forOne', () => {
    it('selects the customer by the id', () => {
      const builder = new AuthPersistenceCustomerBuilder(baseBuilder).forOne('105');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Customer`.`id` AS `Customer_id`, `Customer`.`email` AS `Customer_email`, `Customer`.`passwordHash` AS `Customer_passwordHash`, `Customer`.`status` AS `Customer_status`, `Customer`.`createdAt` AS `Customer_createdAt` FROM `customer` `Customer` WHERE `Customer`.`id` = ?',
        ['105'],
      ]);
    });
  });

  describe('forEmail', () => {
    it('selects the customer by the email', () => {
      const builder = new AuthPersistenceCustomerBuilder(baseBuilder).forEmail('ann@example.com');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Customer`.`id` AS `Customer_id`, `Customer`.`email` AS `Customer_email`, `Customer`.`passwordHash` AS `Customer_passwordHash`, `Customer`.`status` AS `Customer_status`, `Customer`.`createdAt` AS `Customer_createdAt` FROM `customer` `Customer` WHERE `Customer`.`email` = ?',
        ['ann@example.com'],
      ]);
    });
  });
});
