import type { DynamicModule } from '@nestjs/common';

import { BullSetupModule } from '@acme-libs/queue';
import { QueueNameEnum } from '@acme-core/queues';

export class ProductSoldOutArchiveQueue {
  public static readonly NAME = QueueNameEnum.PRODUCT_SOLD_OUT_ARCHIVE;

  public static register(): DynamicModule {
    return BullSetupModule.registerQueue(ProductSoldOutArchiveQueue.NAME);
  }
}
