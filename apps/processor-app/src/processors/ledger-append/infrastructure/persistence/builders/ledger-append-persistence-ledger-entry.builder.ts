import { SelectQueryBuilder } from 'typeorm';

import type { LedgerEntry } from '@acme-core/entities';

export class LedgerAppendPersistenceLedgerEntryBuilder extends SelectQueryBuilder<LedgerEntry> {
  public forOperationKey(operationKey: string): this {
    this.select([`${this.alias}.id`, `${this.alias}.operationKey`]).where(
      `${this.alias}.operationKey = :operationKey`,
      { operationKey },
    );

    return this;
  }
}
