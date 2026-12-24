import { Injectable, type ClassProvider } from '@nestjs/common';

import { MysqlErrorHelper } from '@acme-libs/database';
import type { Nullable } from '@acme-libs/toolkit';
import type { Customer } from '@acme-core/entities';

import { CustomerAggregate, type ICustomerCandidate } from '../../../domain';
import { AUTH_REPOSITORY_PORT, type IAuthRepositoryPort } from '../../../outbound';
import { AuthPersistenceHost } from '../host/auth-persistence.host';

@Injectable()
export class AuthRepository extends AuthPersistenceHost implements IAuthRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IAuthRepositoryPort> = {
    provide: AUTH_REPOSITORY_PORT,
    useClass: AuthRepository,
  };

  public async findByEmail(email: string): Promise<Nullable<CustomerAggregate>> {
    const customerRow = await this.createCustomerBuilder().forEmail(email).getOne();

    return customerRow && AuthRepository.toCustomer(customerRow);
  }

  public async insert(candidate: ICustomerCandidate): Promise<Nullable<CustomerAggregate>> {
    const { email, passwordHash, status } = candidate;
    const customerId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.customerRepository.insertOne({ email, passwordHash, status }),
    );

    if (customerId === null) {
      return null;
    }

    const customerRow = await this.createCustomerBuilder().forOne(customerId).getOneOrFail();

    return AuthRepository.toCustomer(customerRow);
  }

  private static toCustomer(customerRow: Customer): CustomerAggregate {
    const { id, email, passwordHash, status, createdAt } = customerRow;

    return CustomerAggregate.reconstitute({ id, email, passwordHash, status, createdAt });
  }
}
