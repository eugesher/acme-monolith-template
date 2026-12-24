import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import {
  AUTH_COMMON_PORT,
  AuthCommonAccessLostException,
  type IAuthCommonPort,
} from '@acme-staff/contracts/auth';

import { RoleOwnAccessLostException } from '../../domain';
import {
  ROLE_IDENTITY_PORT,
  type IRoleIdentityAssertManagesCommand,
  type IRoleIdentityPort,
} from '../../outbound';

@Injectable()
export class RoleIdentityCommonAdapter implements IRoleIdentityPort {
  public static readonly PROVIDER: ClassProvider<IRoleIdentityPort> = {
    provide: ROLE_IDENTITY_PORT,
    useClass: RoleIdentityCommonAdapter,
  };

  constructor(
    @Inject(AUTH_COMMON_PORT)
    private readonly auth: IAuthCommonPort,
  ) {}

  public async assertManages(command: IRoleIdentityAssertManagesCommand): Promise<void> {
    const { userId } = command;

    try {
      await this.auth.assertManages({ userId });
    } catch (error) {
      if (error instanceof AuthCommonAccessLostException) {
        throw new RoleOwnAccessLostException();
      }

      throw error;
    }
  }
}
