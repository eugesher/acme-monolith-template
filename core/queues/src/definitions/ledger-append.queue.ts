import type { DynamicModule } from '@nestjs/common';

import { BullSetupModule } from '@acme-libs/queue';

import { QueueNameEnum } from '../names/queue-name.enum';

export class LedgerAppendQueue {
  public static readonly NAME = QueueNameEnum.LEDGER_APPEND;

  public static register(): DynamicModule {
    return BullSetupModule.registerQueue(LedgerAppendQueue.NAME);
  }
}
