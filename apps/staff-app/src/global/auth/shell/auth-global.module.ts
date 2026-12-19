import { Global, Module, type ClassProvider } from '@nestjs/common';

import { AuthJwtSetupModule, AuthPermissionSetupModule } from '@acme-libs/auth';
import { AUTH_USER_VALIDATOR_PORT, type IAuthUserValidatorPort } from '@acme-libs/contracts/auth';
import { AuthCommonModule } from '@acme-staff/common/modules';

import { AuthGlobalValidateSubjectCase } from '../application';
import {
  AuthGlobalCredentialsLibAdapter,
  AuthGlobalIdentityCommonAdapter,
} from '../infrastructure';
import { AuthGlobalFacade } from './auth-global.facade';

@Global()
@Module({
  imports: [AuthJwtSetupModule, AuthPermissionSetupModule, AuthCommonModule],
  exports: [AUTH_USER_VALIDATOR_PORT],
  providers: [
    {
      provide: AUTH_USER_VALIDATOR_PORT,
      useClass: AuthGlobalFacade,
    } satisfies ClassProvider<IAuthUserValidatorPort>,
    AuthGlobalValidateSubjectCase,
    AuthGlobalIdentityCommonAdapter.PROVIDER,
    AuthGlobalCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthGlobalModule {}
