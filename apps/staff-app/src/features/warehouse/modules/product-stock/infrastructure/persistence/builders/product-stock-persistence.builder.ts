import { SelectQueryBuilder } from 'typeorm';

import type { ProductStock } from '@acme-core/entities';

export class ProductStockPersistenceBuilder extends SelectQueryBuilder<ProductStock> {
  public forSumOnHand(productId: string): this {
    this.select(`COALESCE(SUM(${this.alias}.quantity), 0)`, 'onHand').where(
      `${this.alias}.productId = :productId`,
      { productId },
    );

    return this;
  }
}
