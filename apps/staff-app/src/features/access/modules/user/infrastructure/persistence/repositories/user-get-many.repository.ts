import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  USER_GET_MANY_REPOSITORY_PORT,
  type IUserGetManyListQuery,
  type IUserGetManyRecord,
  type IUserGetManyRepositoryPort,
  type IUserGetManyUserRoleRecord,
} from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserGetManyRepository
  extends UserPersistenceHost
  implements IUserGetManyRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IUserGetManyRepositoryPort> = {
    provide: USER_GET_MANY_REPOSITORY_PORT,
    useClass: UserGetManyRepository,
  };

  public async list(query: IUserGetManyListQuery): Promise<IUserGetManyRecord> {
    return await this.createStaffUserBuilder().forList(query).getManyAndCount();
  }

  public async findUserRoles(userIds: readonly string[]): Promise<IUserGetManyUserRoleRecord[]> {
    if (userIds.length === 0) {
      return [];
    }

    return await this.createStaffUserRoleBuilder().forUsers(userIds).getMany();
  }
}
