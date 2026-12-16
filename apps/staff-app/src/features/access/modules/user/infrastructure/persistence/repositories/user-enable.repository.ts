import { Injectable, type ClassProvider } from '@nestjs/common';

import { USER_ENABLE_REPOSITORY_PORT, type IUserEnableRepositoryPort } from '../../../outbound';
import { UserBaseRepository } from './base/user-base.repository';

@Injectable()
export class UserEnableRepository extends UserBaseRepository implements IUserEnableRepositoryPort {
  public static readonly PROVIDER: ClassProvider<IUserEnableRepositoryPort> = {
    provide: USER_ENABLE_REPOSITORY_PORT,
    useClass: UserEnableRepository,
  };
}
