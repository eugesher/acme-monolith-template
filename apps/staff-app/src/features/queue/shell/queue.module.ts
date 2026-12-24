import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';

import {
  QueueAccessService,
  QueueDeleteFailedJobCase,
  QueueGetFailedJobsCase,
  QueueGetManyCase,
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
      QueueAccessService,
      QUEUE_REGISTRY_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(QueueGetFailedJobsCase, [
      QueueAccessService,
      QUEUE_REGISTRY_PORT,
    ]),
    ApplicationProviderHelper.create(QueueGetManyCase, [QUEUE_REGISTRY_PORT]),
    ApplicationProviderHelper.create(QueueRetryFailedJobCase, [
      QueueAccessService,
      QUEUE_REGISTRY_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(QueueAccessService, [QUEUE_REGISTRY_PORT]),
    QueueRegistryAdapter.PROVIDER,
  ],
})
export class QueueModule {}
