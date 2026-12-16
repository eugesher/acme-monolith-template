import { Injectable, type ClassProvider } from '@nestjs/common';

import { USER_DISABLE_REPOSITORY_PORT, type IUserDisableRepositoryPort } from '../../../outbound';
import { UserBaseRepository } from './base/user-base.repository';

@Injectable()
export class UserDisableRepository
  extends UserBaseRepository
  implements IUserDisableRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IUserDisableRepositoryPort> = {
    provide: USER_DISABLE_REPOSITORY_PORT,
    useClass: UserDisableRepository,
  };
}
