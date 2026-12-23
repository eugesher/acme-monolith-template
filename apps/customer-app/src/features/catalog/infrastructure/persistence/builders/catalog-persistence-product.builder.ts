import { SelectQueryBuilder } from 'typeorm';

import { ProductStatusEnum } from '@acme-core/domain/product';
import type { Product } from '@acme-core/entities';

import type { ICatalogGetProductsQuery } from '../../../outbound';

export class CatalogPersistenceProductBuilder extends SelectQueryBuilder<Product> {
  public forList(query: ICatalogGetProductsQuery): this {
    const { limit, offset } = query;

    this.select([`${this.alias}.id`, `${this.alias}.sku`, `${this.alias}.name`])
      .where(`${this.alias}.status = :status`, { status: ProductStatusEnum.ACTIVE })
      .orderBy(`${this.alias}.id`, 'DESC')
      .skip(offset)
      .take(limit);

    return this;
  }
}
