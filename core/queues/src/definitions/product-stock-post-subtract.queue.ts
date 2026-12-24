import type { DynamicModule } from '@nestjs/common';

import { BullSetupModule } from '@acme-libs/queue';

import { QueueNameEnum } from '../names/queue-name.enum';

export class ProductStockPostSubtractQueue {
  public static readonly NAME = QueueNameEnum.PRODUCT_STOCK_POST_SUBTRACT;

  public static register(): DynamicModule {
    return BullSetupModule.registerQueue(ProductStockPostSubtractQueue.NAME);
  }
}
