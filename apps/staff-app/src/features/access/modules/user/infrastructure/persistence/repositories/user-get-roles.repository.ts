import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  USER_GET_ROLES_REPOSITORY_PORT,
  type IUserGetRolesRecord,
  type IUserGetRolesRepositoryPort,
} from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserGetRolesRepository
  extends UserPersistenceHost
  implements IUserGetRolesRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IUserGetRolesRepositoryPort> = {
    provide: USER_GET_ROLES_REPOSITORY_PORT,
    useClass: UserGetRolesRepository,
  };

  public async findRoles(userId: string): Promise<IUserGetRolesRecord[]> {
    return await this.createStaffRoleBuilder().forUser(userId).getMany();
  }
}
