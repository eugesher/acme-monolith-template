import { Module, type ClassProvider } from '@nestjs/common';

import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import { AuthCommonFindSubjectCase, AuthCommonLockSubjectCase } from '../application';
import {
  AuthCommonFindSubjectRepository,
  AuthCommonLockSubjectRepository,
} from '../infrastructure';
import { AuthCommonFacade } from './auth-common.facade';

@Module({
  exports: [AUTH_COMMON_PORT],
  providers: [
    {
      provide: AUTH_COMMON_PORT,
      useClass: AuthCommonFacade,
    } satisfies ClassProvider<IAuthCommonPort>,
    AuthCommonFindSubjectCase,
    AuthCommonLockSubjectCase,
    AuthCommonFindSubjectRepository.PROVIDER,
    AuthCommonLockSubjectRepository.PROVIDER,
  ],
})
export class AuthCommonModule {}
