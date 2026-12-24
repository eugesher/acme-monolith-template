import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { LedgerAppendQueue } from '@acme-core/queues';

import { LedgerAppendProcessCase } from '../application';
import { LedgerAppendRepository } from '../infrastructure';
import { LEDGER_APPEND_REPOSITORY_PORT } from '../outbound';
import { LedgerAppendProcessor } from '../presentation';

@Module({
  imports: [LedgerAppendQueue.register()],
  providers: [
    LedgerAppendProcessor,
    ApplicationProviderHelper.create(LedgerAppendProcessCase, [
      LEDGER_APPEND_REPOSITORY_PORT,
      LOGGER_PORT,
    ]),
    LedgerAppendRepository.PROVIDER,
  ],
})
export class LedgerAppendModule {}
