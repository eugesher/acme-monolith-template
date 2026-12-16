import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { Customer, Order, OrderProduct, Product, ProductStock } from '@acme-core/entities';

import { ProductSoldOutArchivePersistenceProductBuilder } from '../product-sold-out-archive-persistence-product.builder';

describe('ProductSoldOutArchivePersistenceProductBuilder', () => {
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

  describe('forActiveSoldOutMany', () => {
    it('selects the ids of the active products whose movements sum to zero or less, products without movements included', () => {
      const builder = new ProductSoldOutArchivePersistenceProductBuilder(
        baseBuilder,
      ).forActiveSoldOutMany();

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT `Product`.`id` AS `Product_id` FROM `product` `Product` LEFT JOIN `product_stock` `ProductStock` ON `ProductStock`.`productId` = `Product`.`id` WHERE `Product`.`status` = ? GROUP BY `Product`.`id` HAVING COALESCE(SUM(`ProductStock`.`quantity`), 0) <= 0 ORDER BY `Product_id` ASC',
        ['active'],
      ]);
    });
  });
});
