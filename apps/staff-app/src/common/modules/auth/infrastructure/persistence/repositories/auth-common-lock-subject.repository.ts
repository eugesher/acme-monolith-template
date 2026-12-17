import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';

import {
  AUTH_COMMON_LOCK_SUBJECT_REPOSITORY_PORT,
  type IAuthCommonLockSubjectRepositoryPort,
  type IAuthCommonLockSubjectStaffUserRecord,
} from '../../../outbound';
import { AuthCommonPersistenceHost } from '../host/auth-common-persistence.host';

@Injectable()
export class AuthCommonLockSubjectRepository
  extends AuthCommonPersistenceHost
  implements IAuthCommonLockSubjectRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IAuthCommonLockSubjectRepositoryPort> = {
    provide: AUTH_COMMON_LOCK_SUBJECT_REPOSITORY_PORT,
    useClass: AuthCommonLockSubjectRepository,
  };

  public async lockActiveOne(id: string): Promise<Nullable<IAuthCommonLockSubjectStaffUserRecord>> {
    return await this.createStaffUserBuilder().forLockActiveOne(id).getOne();
  }
}
