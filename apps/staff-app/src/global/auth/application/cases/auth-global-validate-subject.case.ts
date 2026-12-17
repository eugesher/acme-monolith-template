import { Inject, Injectable } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_GLOBAL_CREDENTIALS_PORT,
  AUTH_GLOBAL_IDENTITY_PORT,
  type IAuthGlobalCredentialsPort,
  type IAuthGlobalIdentityPort,
} from '../../outbound';
import type { IAuthGlobalValidateSubjectCommand, IAuthGlobalValidateSubjectView } from '../types';

@Injectable()
export class AuthGlobalValidateSubjectCase {
  constructor(
    @Inject(AUTH_GLOBAL_CREDENTIALS_PORT)
    private readonly credentials: IAuthGlobalCredentialsPort,
    @Inject(AUTH_GLOBAL_IDENTITY_PORT)
    private readonly identity: IAuthGlobalIdentityPort,
  ) {}

  public async execute(
    command: IAuthGlobalValidateSubjectCommand,
  ): Promise<Nullable<IAuthGlobalValidateSubjectView>> {
    const { token } = command;
    const userId = await this.credentials.verifyAccessToken(token);

    if (!userId) {
      return null;
    }

    return await this.identity.findSubject({ userId });
  }
}
