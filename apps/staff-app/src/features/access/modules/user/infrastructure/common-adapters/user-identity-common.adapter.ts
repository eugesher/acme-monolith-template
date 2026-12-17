import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';
import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import {
  USER_IDENTITY_PORT,
  type IUserIdentityIsManagerCommand,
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

  public async isManager(command: IUserIdentityIsManagerCommand): Promise<boolean> {
    const { userId } = command;
    const subject = await this.auth.lockSubject({ userId });

    return subject?.permissionCodes.includes(PermissionCodeEnum.ACCESS_MANAGE) ?? false;
  }
}
