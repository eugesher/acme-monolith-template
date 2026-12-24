import { AuthUserNotFoundException } from '../../domain';
import type { IAuthIdentityPort } from '../../outbound';
import type { IAuthMeCommand, IAuthMeView } from '../types';

export class AuthMeCase {
  constructor(private readonly identity: IAuthIdentityPort) {}

  public async execute(command: IAuthMeCommand): Promise<IAuthMeView> {
    const { userId } = command;
    const identity = await this.identity.findIdentity({ userId });

    if (!identity) {
      throw new AuthUserNotFoundException(userId);
    }

    return identity;
  }
}
