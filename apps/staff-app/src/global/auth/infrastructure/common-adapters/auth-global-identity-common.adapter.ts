import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';
import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_GLOBAL_IDENTITY_PORT,
  type IAuthGlobalIdentityFindIdentityCommand,
  type IAuthGlobalIdentityPort,
  type IAuthGlobalIdentityView,
} from '../../outbound';

@Injectable()
export class AuthGlobalIdentityCommonAdapter implements IAuthGlobalIdentityPort {
  public static readonly PROVIDER: ClassProvider<IAuthGlobalIdentityPort> = {
    provide: AUTH_GLOBAL_IDENTITY_PORT,
    useClass: AuthGlobalIdentityCommonAdapter,
  };

  constructor(
    @Inject(AUTH_COMMON_PORT)
    private readonly auth: IAuthCommonPort,
  ) {}

  public async findIdentity(
    command: IAuthGlobalIdentityFindIdentityCommand,
  ): Promise<Nullable<IAuthGlobalIdentityView>> {
    const { userId } = command;
    const identity = await this.auth.findIdentity({ userId });

    if (!identity) {
      return null;
    }

    const { id, email, permissionCodes } = identity;

    return { id, email, permissionCodes };
  }
}
