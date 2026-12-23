import { SelectQueryBuilder } from 'typeorm';

import type { Product } from '@acme-core/entities';

export class ProductCorePersistenceBuilder extends SelectQueryBuilder<Product> {
  public forOne(productId: string): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.sku`,
      `${this.alias}.status`,
      `${this.alias}.version`,
      `${this.alias}.updatedAt`,
    ]).where(`${this.alias}.id = :productId`, { productId });

    return this;
  }

  public forLockOne(productId: string): this {
    return this.forOne(productId).setLock('pessimistic_write');
  }

  public forLockMany(productIds: readonly string[]): this {
    this.select([`${this.alias}.id`, `${this.alias}.status`])
      .where(`${this.alias}.id IN (:...productIds)`, { productIds })
      .orderBy(`${this.alias}.id`, 'ASC')
      .setLock('pessimistic_write');

    return this;
  }
}
