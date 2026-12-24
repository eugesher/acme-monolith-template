import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';
import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_IDENTITY_PORT,
  type IAuthIdentityFindIdentityCommand,
  type IAuthIdentityPort,
  type IAuthIdentityView,
} from '../../outbound';

@Injectable()
export class AuthIdentityCommonAdapter implements IAuthIdentityPort {
  public static readonly PROVIDER: ClassProvider<IAuthIdentityPort> = {
    provide: AUTH_IDENTITY_PORT,
    useClass: AuthIdentityCommonAdapter,
  };

  constructor(
    @Inject(AUTH_COMMON_PORT)
    private readonly auth: IAuthCommonPort,
  ) {}

  public async findIdentity(
    command: IAuthIdentityFindIdentityCommand,
  ): Promise<Nullable<IAuthIdentityView>> {
    const { userId } = command;
    const identity = await this.auth.findIdentity({ userId });

    return identity && { id: identity.id, email: identity.email, roles: identity.roles };
  }
}
