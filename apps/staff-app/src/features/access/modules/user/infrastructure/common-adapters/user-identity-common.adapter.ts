import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  AUTH_COMMON_PORT,
  AuthCommonAccessLostException,
  type IAuthCommonPort,
} from '@acme-staff/contracts/auth';

import { UserOwnAccessLostException } from '../../domain';
import {
  USER_IDENTITY_PORT,
  type IUserIdentityAssertManagesCommand,
  type IUserIdentityPort,
} from '../../outbound';

@Injectable()
export class UserIdentityCommonAdapter implements IUserIdentityPort {
  public static readonly PROVIDER: ClassProvider<IUserIdentityPort> = {
    provide: USER_IDENTITY_PORT,
    useClass: UserIdentityCommonAdapter,
  };

  constructor(
    @Inject(AUTH_COMMON_PORT)
    private readonly auth: IAuthCommonPort,
  ) {}

  public async assertManages(command: IUserIdentityAssertManagesCommand): Promise<void> {
    const { userId } = command;

    try {
      await this.auth.assertManages({ userId });
    } catch (error) {
      if (error instanceof AuthCommonAccessLostException) {
        throw new UserOwnAccessLostException();
      }

      throw error;
    }
  }
}
