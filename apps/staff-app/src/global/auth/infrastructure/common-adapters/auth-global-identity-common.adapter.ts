import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';
import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_GLOBAL_IDENTITY_PORT,
  type IAuthGlobalIdentityFindSubjectCommand,
  type IAuthGlobalIdentityPort,
  type IAuthGlobalIdentitySubjectView,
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

  public async findSubject(
    command: IAuthGlobalIdentityFindSubjectCommand,
  ): Promise<Nullable<IAuthGlobalIdentitySubjectView>> {
    const { userId } = command;
    const subject = await this.auth.findSubject({ userId });

    if (!subject) {
      return null;
    }

    const { id, email, permissionCodes } = subject;

    return { id, email, permissionCodes };
  }
}
