import { Global, Module, type ClassProvider } from '@nestjs/common';

import { AuthJwtSetupModule, AuthPermissionSetupModule } from '@acme-libs/auth';
import { ApplicationProviderHelper } from '@acme-libs/observability';
import { AUTH_USER_VALIDATOR_PORT, type IAuthUserValidatorPort } from '@acme-libs/contracts/auth';
import { AuthCommonModule } from '@acme-staff/common/modules';

import { AuthGlobalFindCurrentUserCase } from '../application';
import {
  AuthGlobalCredentialsLibAdapter,
  AuthGlobalIdentityCommonAdapter,
} from '../infrastructure';
import { AUTH_GLOBAL_CREDENTIALS_PORT, AUTH_GLOBAL_IDENTITY_PORT } from '../outbound';
import { AuthGlobalFacade } from '../presentation';

@Global()
@Module({
  imports: [AuthJwtSetupModule, AuthPermissionSetupModule, AuthCommonModule],
  exports: [AUTH_USER_VALIDATOR_PORT],
  providers: [
    {
      provide: AUTH_USER_VALIDATOR_PORT,
      useClass: AuthGlobalFacade,
    } satisfies ClassProvider<IAuthUserValidatorPort>,
    ApplicationProviderHelper.create(AuthGlobalFindCurrentUserCase, [
      AUTH_GLOBAL_CREDENTIALS_PORT,
      AUTH_GLOBAL_IDENTITY_PORT,
    ]),
    AuthGlobalIdentityCommonAdapter.PROVIDER,
    AuthGlobalCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthGlobalModule {}
