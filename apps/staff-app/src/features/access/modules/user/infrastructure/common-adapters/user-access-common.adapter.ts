import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';
import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import { USER_ACCESS_PORT, type IUserAccessPort } from '../../outbound';

@Injectable()
export class UserAccessCommonAdapter implements IUserAccessPort {
  public static readonly PROVIDER: ClassProvider<IUserAccessPort> = {
    provide: USER_ACCESS_PORT,
    useClass: UserAccessCommonAdapter,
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
