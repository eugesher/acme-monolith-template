import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { AuthCommonModule } from '@acme-staff/common/modules';

import { AuthLoginCase, AuthMeCase } from '../application';
import {
  AuthCredentialsLibAdapter,
  AuthIdentityCommonAdapter,
  AuthReadRepository,
} from '../infrastructure';
import { AUTH_CREDENTIALS_PORT, AUTH_IDENTITY_PORT, AUTH_READ_REPOSITORY_PORT } from '../outbound';
import { AuthController } from '../presentation';

@Module({
  imports: [AuthCommonModule],
  controllers: [AuthController],
  providers: [
    ApplicationProviderHelper.create(AuthLoginCase, [
      AUTH_READ_REPOSITORY_PORT,
      AUTH_CREDENTIALS_PORT,
      AUTH_IDENTITY_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(AuthMeCase, [AUTH_IDENTITY_PORT]),
    AuthReadRepository.PROVIDER,
    AuthIdentityCommonAdapter.PROVIDER,
    AuthCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthModule {}
