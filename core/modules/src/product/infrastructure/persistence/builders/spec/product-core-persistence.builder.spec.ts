import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { Customer, Order, OrderProduct, Product, ProductStock } from '@acme-core/entities';

import { ProductCorePersistenceBuilder } from '../product-core-persistence.builder';

describe('ProductCorePersistenceBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<Product>;

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'mysql',
      database: 'acme',
      entities: [Customer, Order, OrderProduct, Product, ProductStock],
    });
    jest.spyOn(dataSource.driver, 'connect').mockResolvedValue();
    jest.spyOn(dataSource.driver, 'afterConnect').mockResolvedValue();

    await dataSource.initialize();
  });

  beforeEach(() => {
    baseBuilder = dataSource.getRepository(Product).createQueryBuilder(Product.name);
  });

  describe('forOne', () => {
    it('selects the product by id', () => {
      const builder = new ProductCorePersistenceBuilder(baseBuilder).forOne('100');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id`, `Product`.`sku` AS `Product_sku`, `Product`.`name` AS `Product_name`, `Product`.`status` AS `Product_status`, `Product`.`version` AS `Product_version`, `Product`.`createdAt` AS `Product_createdAt`, `Product`.`updatedAt` AS `Product_updatedAt` FROM `product` `Product` WHERE `Product`.`id` = ?',
        ['100'],
      ]);
    });
  });

  describe('forLockOne', () => {
    it('selects the product under an exclusive lock', () => {
      const builder = new ProductCorePersistenceBuilder(baseBuilder).forLockOne('100');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id`, `Product`.`sku` AS `Product_sku`, `Product`.`name` AS `Product_name`, `Product`.`status` AS `Product_status`, `Product`.`version` AS `Product_version`, `Product`.`createdAt` AS `Product_createdAt`, `Product`.`updatedAt` AS `Product_updatedAt` FROM `product` `Product` WHERE `Product`.`id` = ? FOR UPDATE',
        ['100'],
      ]);
    });
  });

  describe('forLockMany', () => {
    it('selects the given products in id order under an exclusive lock', () => {
      const builder = new ProductCorePersistenceBuilder(baseBuilder).forLockMany(['100', '101']);

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id`, `Product`.`sku` AS `Product_sku`, `Product`.`name` AS `Product_name`, `Product`.`status` AS `Product_status`, `Product`.`version` AS `Product_version`, `Product`.`createdAt` AS `Product_createdAt`, `Product`.`updatedAt` AS `Product_updatedAt` FROM `product` `Product` WHERE `Product`.`id` IN (?, ?) ORDER BY `Product_id` ASC FOR UPDATE',
        ['100', '101'],
      ]);
    });
  });

  describe('forSoldOut', () => {
    it('selects the ids of the products on sale whose movements sum to zero or less, products without movements included', () => {
      const builder = new ProductCorePersistenceBuilder(baseBuilder).forSoldOut({
        productIds: undefined,
      });

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id` FROM `product` `Product` LEFT JOIN `product_stock` `ProductStock` ON `ProductStock`.`productId` = `Product`.`id` WHERE `Product`.`status` = ? GROUP BY `Product`.`id` HAVING COALESCE(SUM(`ProductStock`.`quantity`), 0) <= 0 ORDER BY `Product_id` ASC',
        ['active'],
      ]);
    });

    it('looks only at the given products', () => {
      const builder = new ProductCorePersistenceBuilder(baseBuilder).forSoldOut({
        productIds: ['100', '101'],
      });

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id` FROM `product` `Product` LEFT JOIN `product_stock` `ProductStock` ON `ProductStock`.`productId` = `Product`.`id` WHERE `Product`.`status` = ? AND `Product`.`id` IN (?, ?) GROUP BY `Product`.`id` HAVING COALESCE(SUM(`ProductStock`.`quantity`), 0) <= 0 ORDER BY `Product_id` ASC',
        ['active', '100', '101'],
      ]);
    });
  });
});
