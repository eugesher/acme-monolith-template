import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_READ_REPOSITORY_PORT,
  type IAuthReadRepositoryPort,
  type IAuthUserCredentialsView,
} from '../../../outbound';
import { AuthPersistenceHost } from '../host/auth-persistence.host';

@Injectable()
export class AuthReadRepository extends AuthPersistenceHost implements IAuthReadRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IAuthReadRepositoryPort> = {
    provide: AUTH_READ_REPOSITORY_PORT,
    useClass: AuthReadRepository,
  };

  public async findCredentials(email: string): Promise<Nullable<IAuthUserCredentialsView>> {
    const userRow = await this.createStaffUserBuilder().forEmail(email).getOne();

    return userRow && { id: userRow.id, passwordHash: userRow.passwordHash };
  }
}
