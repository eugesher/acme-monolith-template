import { Injectable, type ClassProvider } from '@nestjs/common';

import type { PermissionCodeEnum } from '@acme-libs/kernel';

import {
  AUTH_COMMON_EXISTS_ACCESS_MANAGER_REPOSITORY_PORT,
  type IAuthCommonExistsAccessManagerRepositoryPort,
} from '../../../outbound';
import { AuthCommonPersistenceHost } from '../host/auth-common-persistence.host';

@Injectable()
export class AuthCommonExistsAccessManagerRepository
  extends AuthCommonPersistenceHost
  implements IAuthCommonExistsAccessManagerRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IAuthCommonExistsAccessManagerRepositoryPort> = {
    provide: AUTH_COMMON_EXISTS_ACCESS_MANAGER_REPOSITORY_PORT,
    useClass: AuthCommonExistsAccessManagerRepository,
  };

  public async existsActiveByPermission(code: PermissionCodeEnum): Promise<boolean> {
    return await this.createStaffUserBuilder().forActivePermission(code).getExists();
  }
}
