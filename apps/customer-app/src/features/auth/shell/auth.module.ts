import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { LedgerCoreModule } from '@acme-core/modules/ledger';

import { AuthLoginCase, AuthRegisterCase } from '../application';
import {
  AuthCredentialsLibAdapter,
  AuthLedgerCoreAdapter,
  AuthRepository,
} from '../infrastructure';
import { AUTH_CREDENTIALS_PORT, AUTH_LEDGER_PORT, AUTH_REPOSITORY_PORT } from '../outbound';
import { AuthController } from '../presentation';

@Module({
  imports: [LedgerCoreModule],
  controllers: [AuthController],
  providers: [
    ApplicationProviderHelper.create(AuthLoginCase, [
      AUTH_REPOSITORY_PORT,
      AUTH_CREDENTIALS_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(AuthRegisterCase, [
      AUTH_REPOSITORY_PORT,
      AUTH_CREDENTIALS_PORT,
      AUTH_LEDGER_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    AuthRepository.PROVIDER,
    AuthLedgerCoreAdapter.PROVIDER,
    AuthCredentialsLibAdapter.PROVIDER,
  ],
})
export class AuthModule {}
