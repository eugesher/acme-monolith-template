import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type { StaffUser } from '@acme-staff/common/entities';

import {
  AUTH_COMMON_READ_REPOSITORY_PORT,
  type IAuthCommonReadRepositoryPort,
  type IAuthCommonUserView,
} from '../../../outbound';
import { AuthCommonPersistenceHost } from '../host/auth-common-persistence.host';

@Injectable()
export class AuthCommonReadRepository
  extends AuthCommonPersistenceHost
  implements IAuthCommonReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IAuthCommonReadRepositoryPort> = {
    provide: AUTH_COMMON_READ_REPOSITORY_PORT,
    useClass: AuthCommonReadRepository,
  };

  public async findActiveOne(userId: string): Promise<Nullable<IAuthCommonUserView>> {
    const userRow = await this.createStaffUserBuilder().forActiveOne(userId).getOne();

    return userRow && AuthCommonReadRepository.toView(userRow);
  }

  public async lockActiveOne(userId: string): Promise<Nullable<IAuthCommonUserView>> {
    const userRow = await this.createStaffUserBuilder().forLockActiveOne(userId).getOne();

    return userRow && AuthCommonReadRepository.toView(userRow);
  }

  private static toView(userRow: StaffUser): IAuthCommonUserView {
    const { id, email, userRoles } = userRow;

    return {
      id,
      email,
      roles: userRoles.map(({ role }) => ({
        id: role.id,
        name: role.name,
        permissionCodes: role.rolePermissions.map(({ code }) => code),
      })),
    };
  }
}
