import { SelectQueryBuilder } from 'typeorm';

import { ProductStatusEnum } from '@acme-core/domain/product';
import { ProductStock, type Product } from '@acme-core/entities';

export class ProductSoldOutArchivePersistenceProductBuilder extends SelectQueryBuilder<Product> {
  public forActiveSoldOutMany(): this {
    this.select([`${this.alias}.id`])
      .leftJoin(
        ProductStock,
        ProductStock.name,
        `${ProductStock.name}.productId = ${this.alias}.id`,
      )
      .where(`${this.alias}.status = :status`, { status: ProductStatusEnum.ACTIVE })
      .groupBy(`${this.alias}.id`)
      .having(`COALESCE(SUM(${ProductStock.name}.quantity), 0) <= 0`)
      .orderBy(`${this.alias}.id`, 'ASC');

    return this;
  }
}
