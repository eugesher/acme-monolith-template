import { DataSource, type SelectQueryBuilder } from 'typeorm';

import { Customer, Order, OrderProduct, Product, ProductStock } from '@acme-core/entities';

import { ProductStockPersistenceBuilder } from '../product-stock-persistence.builder';

describe('ProductStockPersistenceBuilder', () => {
  let dataSource: DataSource;
  let baseBuilder: SelectQueryBuilder<ProductStock>;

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
    baseBuilder = dataSource.getRepository(ProductStock).createQueryBuilder(ProductStock.name);
  });

  describe('forSumOnHand', () => {
    it('sums the movements of the product without a lock', () => {
      const builder = new ProductStockPersistenceBuilder(baseBuilder).forSumOnHand('12');

      expect(builder.getQueryAndParameters()).toEqual([
        'SELECT COALESCE(SUM(`ProductStock`.`quantity`), 0) AS `onHand` FROM `product_stock` `ProductStock` WHERE `ProductStock`.`productId` = ?',
        ['12'],
      ]);
    });
  });
});
