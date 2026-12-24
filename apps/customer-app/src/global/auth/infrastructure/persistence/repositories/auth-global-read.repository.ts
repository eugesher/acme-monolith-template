import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_GLOBAL_READ_REPOSITORY_PORT,
  type IAuthGlobalCustomerView,
  type IAuthGlobalReadRepositoryPort,
} from '../../../outbound';
import { AuthGlobalPersistenceHost } from '../host/auth-global-persistence.host';

@Injectable()
export class AuthGlobalReadRepository
  extends AuthGlobalPersistenceHost
  implements IAuthGlobalReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IAuthGlobalReadRepositoryPort> = {
    provide: AUTH_GLOBAL_READ_REPOSITORY_PORT,
    useClass: AuthGlobalReadRepository,
  };

  public async findActiveOne(customerId: string): Promise<Nullable<IAuthGlobalCustomerView>> {
    const customerRow = await this.createCustomerBuilder().forActiveOne(customerId).getOne();

    return customerRow && { id: customerRow.id, email: customerRow.email };
  }
}
