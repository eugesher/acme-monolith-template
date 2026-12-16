import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, type ClassProvider } from '@nestjs/common';
import type { Queue } from 'bullmq';

import {
  PRODUCT_SOLD_OUT_ARCHIVE_SCHEDULE_PORT,
  type IProductSoldOutArchiveSchedulePort,
  type IProductSoldOutArchiveScheduleRegisterCommand,
} from '../../outbound';
import { ProductSoldOutArchiveQueue, type IProductSoldOutArchiveQueuePayload } from '../../queues';

@Injectable()
export class ProductSoldOutArchiveScheduleQueueAdapter implements IProductSoldOutArchiveSchedulePort {
  public static readonly PROVIDER: ClassProvider<IProductSoldOutArchiveSchedulePort> = {
    provide: PRODUCT_SOLD_OUT_ARCHIVE_SCHEDULE_PORT,
    useClass: ProductSoldOutArchiveScheduleQueueAdapter,
  };

  constructor(
    @InjectQueue(ProductSoldOutArchiveQueue.NAME)
    private readonly queue: Queue<IProductSoldOutArchiveQueuePayload>,
  ) {}

  public async register(command: IProductSoldOutArchiveScheduleRegisterCommand): Promise<void> {
    const { pattern } = command;

    await this.queue.upsertJobScheduler(
      ProductSoldOutArchiveQueue.NAME,
      { pattern },
      { name: ProductSoldOutArchiveQueue.NAME },
    );
  }
}
