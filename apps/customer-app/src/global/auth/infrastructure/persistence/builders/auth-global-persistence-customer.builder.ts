import { SelectQueryBuilder } from 'typeorm';

import { AccountStatusEnum } from '@acme-core/domain/account';
import type { Customer } from '@acme-core/entities';

export class AuthGlobalPersistenceCustomerBuilder extends SelectQueryBuilder<Customer> {
  public forActiveOne(id: string): this {
    this.select([`${this.alias}.id`, `${this.alias}.email`])
      .where(`${this.alias}.id = :id`, { id })
      .andWhere(`${this.alias}.status = :status`, { status: AccountStatusEnum.ACTIVE });

    return this;
  }
}
