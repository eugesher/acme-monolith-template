import { Module } from '@nestjs/common';

import { LedgerCoreModule } from '@acme-core/modules/ledger';

import { AuthLoginCase, AuthRegisterCase } from '../application';
import {
  AuthCredentialsLibAdapter,
  AuthLedgerCoreAdapter,
  AuthLoginRepository,
  AuthRegisterRepository,
  AuthTransactionAdapter,
} from '../infrastructure';
import { AuthController } from './auth.controller';

@Module({
  imports: [LedgerCoreModule],
  controllers: [AuthController],
  providers: [
    AuthLoginCase,
    AuthRegisterCase,
    AuthLoginRepository.PROVIDER,
    AuthRegisterRepository.PROVIDER,
    AuthLedgerCoreAdapter.PROVIDER,
    AuthCredentialsLibAdapter.PROVIDER,
    AuthTransactionAdapter.PROVIDER,
  ],
})
export class AuthModule {}
