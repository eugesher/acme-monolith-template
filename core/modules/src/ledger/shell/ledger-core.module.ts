import { Module } from '@nestjs/common';

import { LedgerAppendQueue } from '@acme-core/queues';
import { LEDGER_CORE_PORT } from '@acme-core/contracts/ledger';

import {
  LedgerCoreConfigEnqueueRetryAttemptsProvider,
  LedgerCoreConfigRedisCommandTimeoutMsProvider,
  LedgerCoreQueueAdapter,
} from '../infrastructure';

@Module({
  imports: [LedgerAppendQueue.register()],
  exports: [LEDGER_CORE_PORT],
  providers: [
    LedgerCoreQueueAdapter.PROVIDER,
    LedgerCoreConfigEnqueueRetryAttemptsProvider,
    LedgerCoreConfigRedisCommandTimeoutMsProvider,
  ],
})
export class LedgerCoreModule {}
