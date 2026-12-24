import type { Nullable } from '@acme-libs/toolkit';

import type { IAuthGlobalCredentialsPort, IAuthGlobalIdentityPort } from '../../outbound';
import type { IAuthGlobalFindCurrentUserCommand, IAuthGlobalFindCurrentUserView } from '../types';

export class AuthGlobalFindCurrentUserCase {
  constructor(
    private readonly credentials: IAuthGlobalCredentialsPort,
    private readonly identity: IAuthGlobalIdentityPort,
  ) {}

  public async execute(
    command: IAuthGlobalFindCurrentUserCommand,
  ): Promise<Nullable<IAuthGlobalFindCurrentUserView>> {
    const { token } = command;
    const userId = await this.credentials.verifyAccessToken(token);

    if (!userId) {
      return null;
    }

    return await this.identity.findIdentity({ userId });
  }
}
