import type { DynamicModule } from '@nestjs/common';

import { BullSetupModule } from '@acme-libs/queue';
import { QueueNameEnum } from '@acme-core/queues';

export class IdempotencyPurgeQueue {
  public static readonly NAME = QueueNameEnum.IDEMPOTENCY_PURGE;

  public static register(): DynamicModule {
    return BullSetupModule.registerQueue(IdempotencyPurgeQueue.NAME);
  }
}
