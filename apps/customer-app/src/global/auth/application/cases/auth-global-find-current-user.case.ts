import type { Nullable } from '@acme-libs/toolkit';

import type { IAuthGlobalCredentialsPort, IAuthGlobalReadRepositoryPort } from '../../outbound';
import type { IAuthGlobalFindCurrentUserCommand, IAuthGlobalFindCurrentUserView } from '../types';

export class AuthGlobalFindCurrentUserCase {
  constructor(
    private readonly readRepository: IAuthGlobalReadRepositoryPort,
    private readonly credentials: IAuthGlobalCredentialsPort,
  ) {}

  public async execute(
    command: IAuthGlobalFindCurrentUserCommand,
  ): Promise<Nullable<IAuthGlobalFindCurrentUserView>> {
    const { token } = command;
    const customerId = await this.credentials.verifyAccessToken(token);

    if (!customerId) {
      return null;
    }

    return await this.readRepository.findActiveOne(customerId);
  }
}
