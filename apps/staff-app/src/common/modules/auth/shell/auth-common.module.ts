import { Module, type ClassProvider } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { AUTH_COMMON_PORT, type IAuthCommonPort } from '@acme-staff/contracts/auth';

import { AuthCommonAssertManagesCase, AuthCommonFindIdentityCase } from '../application';
import { AuthCommonReadRepository } from '../infrastructure';
import { AUTH_COMMON_READ_REPOSITORY_PORT } from '../outbound';
import { AuthCommonFacade } from '../presentation';

@Module({
  exports: [AUTH_COMMON_PORT],
  providers: [
    {
      provide: AUTH_COMMON_PORT,
      useClass: AuthCommonFacade,
    } satisfies ClassProvider<IAuthCommonPort>,
    ApplicationProviderHelper.create(AuthCommonAssertManagesCase, [
      AUTH_COMMON_READ_REPOSITORY_PORT,
    ]),
    ApplicationProviderHelper.create(AuthCommonFindIdentityCase, [
      AUTH_COMMON_READ_REPOSITORY_PORT,
    ]),
    AuthCommonReadRepository.PROVIDER,
  ],
})
export class AuthCommonModule {}
