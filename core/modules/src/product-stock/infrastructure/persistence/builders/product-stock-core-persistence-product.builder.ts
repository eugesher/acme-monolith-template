import { SelectQueryBuilder } from 'typeorm';

import type { Product } from '@acme-core/entities';

export class ProductStockCorePersistenceProductBuilder extends SelectQueryBuilder<Product> {
  public forLockMany(productIds: readonly string[]): this {
    this.select([`${this.alias}.id`, `${this.alias}.sku`])
      .where(`${this.alias}.id IN (:...productIds)`, { productIds })
      .orderBy(`${this.alias}.id`, 'ASC')
      .setLock('pessimistic_write');

    return this;
  }
}
