import { SelectQueryBuilder } from 'typeorm';

import type { IdempotencyKey } from '@acme-core/entities';

import type { IIdempotencyCoreFindByKeyQuery } from '../../../outbound';

export class IdempotencyCorePersistenceBuilder extends SelectQueryBuilder<IdempotencyKey> {
  public forKey(query: IIdempotencyCoreFindByKeyQuery): this {
    const { scope, key } = query;

    this.select([
      `${this.alias}.id`,
      `${this.alias}.scope`,
      `${this.alias}.idempotencyKey`,
      `${this.alias}.requestFingerprint`,
      `${this.alias}.status`,
      `${this.alias}.responseBody`,
    ])
      .where(`${this.alias}.scope = :scope`, { scope })
      .andWhere(`${this.alias}.idempotencyKey = :key`, { key });

    return this;
  }
}
