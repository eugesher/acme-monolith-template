import { Injectable, type ClassProvider } from '@nestjs/common';

import type { PermissionCodeEnum } from '@acme-libs/kernel';

import {
  AUTH_COMMON_LOCK_ACCESS_REPOSITORY_PORT,
  type IAuthCommonLockAccessRepositoryPort,
} from '../../../outbound';
import { AuthCommonPersistenceHost } from '../host/auth-common-persistence.host';

@Injectable()
export class AuthCommonLockAccessRepository
  extends AuthCommonPersistenceHost
  implements IAuthCommonLockAccessRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IAuthCommonLockAccessRepositoryPort> = {
    provide: AUTH_COMMON_LOCK_ACCESS_REPOSITORY_PORT,
    useClass: AuthCommonLockAccessRepository,
  };

  public async lockByCode(code: PermissionCodeEnum): Promise<void> {
    await this.createStaffRolePermissionBuilder().forLockCode(code).getMany();
  }
}
