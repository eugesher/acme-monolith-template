import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';

import {
  QueueDeleteFailedJobCase,
  QueueGetFailedJobsCase,
  QueueGetManyCase,
  QueueLoadService,
  QueueRetryFailedJobCase,
} from '../application';
import { QueueRegistryAdapter } from '../infrastructure';
import { QUEUE_REGISTRY_PORT } from '../outbound';
import { QueueController } from '../presentation';

@Module({
  imports: [LedgerAppendQueue.register(), ProductStockPostSubtractQueue.register()],
  controllers: [QueueController],
  providers: [
    ApplicationProviderHelper.create(QueueDeleteFailedJobCase, [
      QueueLoadService,
      QUEUE_REGISTRY_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(QueueGetFailedJobsCase, [
      QueueLoadService,
      QUEUE_REGISTRY_PORT,
    ]),
    ApplicationProviderHelper.create(QueueGetManyCase, [QUEUE_REGISTRY_PORT]),
    ApplicationProviderHelper.create(QueueRetryFailedJobCase, [
      QueueLoadService,
      QUEUE_REGISTRY_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(QueueLoadService, [QUEUE_REGISTRY_PORT]),
    QueueRegistryAdapter.PROVIDER,
  ],
})
export class QueueModule {}
