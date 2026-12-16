import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { OnApplicationBootstrap } from '@nestjs/common';

import { CorrelationContextHelper } from '@acme-libs/observability';

import {
  ProductSoldOutArchiveProcessCase,
  ProductSoldOutArchiveScheduleCase,
} from '../application';
import { ProductSoldOutArchiveQueue } from '../queues';

@Processor(ProductSoldOutArchiveQueue.NAME)
export class ProductSoldOutArchiveProcessor extends WorkerHost implements OnApplicationBootstrap {
  constructor(
    private readonly scheduleCase: ProductSoldOutArchiveScheduleCase,
    private readonly processCase: ProductSoldOutArchiveProcessCase,
  ) {
    super();
  }

  public async onApplicationBootstrap(): Promise<void> {
    await CorrelationContextHelper.run(() => this.scheduleCase.execute());
  }

  public async process(): Promise<void> {
    await CorrelationContextHelper.run(() => this.processCase.execute());
  }
}
