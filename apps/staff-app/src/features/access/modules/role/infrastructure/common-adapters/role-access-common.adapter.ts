import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';
import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import { ROLE_ACCESS_PORT, type IRoleAccessPort } from '../../outbound';

@Injectable()
export class RoleAccessCommonAdapter implements IRoleAccessPort {
  public static readonly PROVIDER: ClassProvider<IRoleAccessPort> = {
    provide: ROLE_ACCESS_PORT,
    useClass: RoleAccessCommonAdapter,
  };

  constructor(
    @Inject(AUTH_COMMON_PORT)
    private readonly authCommon: IAuthCommonPort,
  ) {}

  public async isManager(userId: string): Promise<boolean> {
    const subject = await this.authCommon.findSubject({ userId });

    return subject?.permissionCodes.includes(PermissionCodeEnum.ACCESS_MANAGE) ?? false;
  }
}
