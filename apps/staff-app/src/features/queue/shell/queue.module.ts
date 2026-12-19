import { Module } from '@nestjs/common';

import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';

import {
  QueueAccessService,
  QueueDeleteFailedJobCase,
  QueueGetFailedJobsCase,
  QueueGetManyCase,
  QueueRetryFailedJobCase,
} from '../application';
import { QueueRegistryAdapter } from '../infrastructure';
import { QueueController } from './queue.controller';

@Module({
  imports: [LedgerAppendQueue.register(), ProductStockPostSubtractQueue.register()],
  controllers: [QueueController],
  providers: [
    QueueDeleteFailedJobCase,
    QueueGetFailedJobsCase,
    QueueGetManyCase,
    QueueRetryFailedJobCase,
    QueueAccessService,
    QueueRegistryAdapter.PROVIDER,
  ],
})
export class QueueModule {}
