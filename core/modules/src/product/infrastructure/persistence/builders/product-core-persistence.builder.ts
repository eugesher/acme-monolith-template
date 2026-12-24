import { SelectQueryBuilder } from 'typeorm';

import { ProductStatusEnum } from '@acme-core/domain/product';
import { ProductStock, type Product } from '@acme-core/entities';

import type { IProductCoreFindSoldOutIdsQuery } from '../../../outbound';

export class ProductCorePersistenceBuilder extends SelectQueryBuilder<Product> {
  public forOne(productId: string): this {
    this.selectProduct().where(`${this.alias}.id = :productId`, { productId });

    return this;
  }

  public forLockOne(productId: string): this {
    this.forOne(productId).setLock('pessimistic_write');

    return this;
  }

  public forLockMany(productIds: readonly string[]): this {
    this.selectProduct()
      .where(`${this.alias}.id IN (:...productIds)`, { productIds })
      .orderBy(`${this.alias}.id`, 'ASC')
      .setLock('pessimistic_write');

    return this;
  }

  public forSoldOut(query: IProductCoreFindSoldOutIdsQuery): this {
    const { productIds } = query;

    this.select([`${this.alias}.id`])
      .leftJoin(
        ProductStock,
        ProductStock.name,
        `${ProductStock.name}.productId = ${this.alias}.id`,
      )
      .where(`${this.alias}.status = :status`, { status: ProductStatusEnum.ACTIVE });

    if (productIds !== undefined) {
      this.andWhere(`${this.alias}.id IN (:...productIds)`, { productIds });
    }

    this.groupBy(`${this.alias}.id`)
      .having(`COALESCE(SUM(${ProductStock.name}.quantity), 0) <= 0`)
      .orderBy(`${this.alias}.id`, 'ASC');

    return this;
  }

  private selectProduct(): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.sku`,
      `${this.alias}.name`,
      `${this.alias}.status`,
      `${this.alias}.version`,
      `${this.alias}.createdAt`,
      `${this.alias}.updatedAt`,
    ]);

    return this;
  }
}
