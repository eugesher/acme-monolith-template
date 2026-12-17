import { Global, Module, type ClassProvider } from '@nestjs/common';

import { AuthJwtSetupModule } from '@acme-libs/auth';
import { AUTH_USER_VALIDATOR_PORT, type IAuthUserValidatorPort } from '@acme-libs/contracts/auth';

import { AuthGlobalValidateSubjectCase } from '../application';
import {
  AuthGlobalCredentialsLibAdapter,
  AuthGlobalValidateSubjectRepository,
} from '../infrastructure';
import { AuthGlobalFacade } from './auth-global.facade';

@Global()
@Module({
  imports: [AuthJwtSetupModule],
  exports: [AUTH_USER_VALIDATOR_PORT],
  providers: [
    {
      provide: AUTH_USER_VALIDATOR_PORT,
      useClass: AuthGlobalFacade,
    } satisfies ClassProvider<IAuthUserValidatorPort>,
    AuthGlobalValidateSubjectCase,
    AuthGlobalValidateSubjectRepository.PROVIDER,
    AuthGlobalCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthGlobalModule {}
