import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  USER_ACCESS_REPOSITORY_PORT,
  type IUserAccessRecord,
  type IUserAccessRepositoryPort,
} from '../../../outbound';
import { UserPersistenceHost } from '../host/user-persistence.host';

@Injectable()
export class UserAccessRepository extends UserPersistenceHost implements IUserAccessRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IUserAccessRepositoryPort> = {
    provide: USER_ACCESS_REPOSITORY_PORT,
    useClass: UserAccessRepository,
  };

  public async findOne(userId: string): Promise<Nullable<IUserAccessRecord>> {
    return await this.createStaffUserBuilder().forOne(userId).getOne();
  }

  public async lockOne(userId: string): Promise<Nullable<IUserAccessRecord>> {
    return await this.createStaffUserBuilder().forLockOne(userId).getOne();
  }
}
