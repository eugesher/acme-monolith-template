import { Module, type ClassProvider } from '@nestjs/common';

import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import {
  AuthCommonExistsAccessManagerCase,
  AuthCommonFindSubjectCase,
  AuthCommonLockAccessCase,
} from '../application';
import {
  AuthCommonExistsAccessManagerRepository,
  AuthCommonFindSubjectRepository,
  AuthCommonLockAccessRepository,
} from '../infrastructure';
import { AuthCommonFacade } from './auth-common.facade';

@Module({
  exports: [AUTH_COMMON_PORT],
  providers: [
    {
      provide: AUTH_COMMON_PORT,
      useClass: AuthCommonFacade,
    } satisfies ClassProvider<IAuthCommonPort>,
    AuthCommonExistsAccessManagerCase,
    AuthCommonFindSubjectCase,
    AuthCommonLockAccessCase,
    AuthCommonExistsAccessManagerRepository.PROVIDER,
    AuthCommonFindSubjectRepository.PROVIDER,
    AuthCommonLockAccessRepository.PROVIDER,
  ],
})
export class AuthCommonModule {}
