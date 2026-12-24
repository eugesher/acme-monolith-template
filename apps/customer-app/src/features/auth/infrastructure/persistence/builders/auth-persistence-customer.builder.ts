import { SelectQueryBuilder } from 'typeorm';

import type { Customer } from '@acme-core/entities';

export class AuthPersistenceCustomerBuilder extends SelectQueryBuilder<Customer> {
  public forOne(customerId: string): this {
    this.selectCustomer().where(`${this.alias}.id = :customerId`, { customerId });

    return this;
  }

  public forEmail(email: string): this {
    this.selectCustomer().where(`${this.alias}.email = :email`, { email });

    return this;
  }

  private selectCustomer(): this {
    this.select([
      `${this.alias}.id`,
      `${this.alias}.email`,
      `${this.alias}.passwordHash`,
      `${this.alias}.status`,
      `${this.alias}.createdAt`,
    ]);

    return this;
  }
}
