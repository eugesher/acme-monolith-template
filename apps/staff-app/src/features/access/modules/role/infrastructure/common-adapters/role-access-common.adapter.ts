import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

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

  public async lock(): Promise<void> {
    await this.authCommon.lockAccess();
  }

  public async existsManager(): Promise<boolean> {
    return await this.authCommon.existsAccessManager();
  }
}
