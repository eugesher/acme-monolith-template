import { Module, type ClassProvider } from '@nestjs/common';

import { LedgerAppendQueue } from '@acme-core/queues';
import { LEDGER_CORE_PORT, type ILedgerCorePort } from '@acme-core/contracts/ledger';

import { LedgerCoreEnqueueCase } from '../application';
import {
  LedgerCoreAppendQueueAdapter,
  LedgerCoreConfigEnqueueRetryAttemptsProvider,
  LedgerCoreConfigRedisCommandTimeoutMsProvider,
} from '../infrastructure';
import { LedgerCoreFacade } from './ledger-core.facade';

@Module({
  imports: [LedgerAppendQueue.register()],
  exports: [LEDGER_CORE_PORT],
  providers: [
    {
      provide: LEDGER_CORE_PORT,
      useClass: LedgerCoreFacade,
    } satisfies ClassProvider<ILedgerCorePort>,
    LedgerCoreEnqueueCase,
    LedgerCoreAppendQueueAdapter.PROVIDER,
    LedgerCoreConfigEnqueueRetryAttemptsProvider,
    LedgerCoreConfigRedisCommandTimeoutMsProvider,
  ],
})
export class LedgerCoreModule {}
