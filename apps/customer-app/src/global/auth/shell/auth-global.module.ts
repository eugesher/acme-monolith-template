import { Global, Module, type ClassProvider } from '@nestjs/common';

import { AuthJwtSetupModule } from '@acme-libs/auth';
import { ApplicationProviderHelper } from '@acme-libs/observability';
import { AUTH_USER_VALIDATOR_PORT, type IAuthUserValidatorPort } from '@acme-libs/contracts/auth';

import { AuthGlobalFindCurrentUserCase } from '../application';
import { AuthGlobalCredentialsLibAdapter, AuthGlobalReadRepository } from '../infrastructure';
import { AUTH_GLOBAL_CREDENTIALS_PORT, AUTH_GLOBAL_READ_REPOSITORY_PORT } from '../outbound';
import { AuthGlobalFacade } from '../presentation';

@Global()
@Module({
  imports: [AuthJwtSetupModule],
  exports: [AUTH_USER_VALIDATOR_PORT],
  providers: [
    {
      provide: AUTH_USER_VALIDATOR_PORT,
      useClass: AuthGlobalFacade,
    } satisfies ClassProvider<IAuthUserValidatorPort>,
    ApplicationProviderHelper.create(AuthGlobalFindCurrentUserCase, [
      AUTH_GLOBAL_READ_REPOSITORY_PORT,
      AUTH_GLOBAL_CREDENTIALS_PORT,
    ]),
    AuthGlobalReadRepository.PROVIDER,
    AuthGlobalCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthGlobalModule {}
