import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';
import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import {
  ROLE_IDENTITY_PORT,
  type IRoleIdentityIsManagerCommand,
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

  public async isManager(command: IRoleIdentityIsManagerCommand): Promise<boolean> {
    const { userId } = command;
    const subject = await this.auth.lockSubject({ userId });

    return subject?.permissionCodes.includes(PermissionCodeEnum.ACCESS_MANAGE) ?? false;
  }
}
