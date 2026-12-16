import type { DynamicModule } from '@nestjs/common';

import { BullSetupModule } from '@acme-libs/queue';

export class ProductSoldOutArchiveQueue {
  public static readonly NAME = 'product-sold-out-archive';

  public static register(): DynamicModule {
    return BullSetupModule.registerQueue(ProductSoldOutArchiveQueue.NAME);
  }
}
