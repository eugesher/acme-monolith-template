import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import { PRODUCT_CORE_PORT, type IProductCorePort } from '@acme-core/contracts/product';

import { ProductSoldOutArchiveQueue, type IProductSoldOutArchiveQueuePayload } from '../queues';

@Processor(ProductSoldOutArchiveQueue.NAME)
export class ProductSoldOutArchiveProcessor extends WorkerHost implements OnApplicationBootstrap {
  private static readonly PATTERN = '*/5 * * * *';

  constructor(
    @InjectQueue(ProductSoldOutArchiveQueue.NAME)
    private readonly queue: Queue<IProductSoldOutArchiveQueuePayload>,
    @Inject(PRODUCT_CORE_PORT)
    private readonly product: IProductCorePort,
    @InjectPinoLogger(ProductSoldOutArchiveProcessor.name)
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  public async onApplicationBootstrap(): Promise<void> {
    await CorrelationContextHelper.run(() => this.schedule());
  }

  public async process(): Promise<void> {
    await CorrelationContextHelper.run(() => this.archiveSoldOut());
  }

  private async schedule(): Promise<void> {
    const pattern = ProductSoldOutArchiveProcessor.PATTERN;

    await this.queue.upsertJobScheduler(
      ProductSoldOutArchiveQueue.NAME,
      { pattern },
      { name: ProductSoldOutArchiveQueue.NAME },
    );

    this.logger.info({ pattern }, 'Sold-out archive scheduled');
  }

  private async archiveSoldOut(): Promise<void> {
    try {
      await this.product.archiveSoldOut({
        productIds: undefined,
        actorType: ActorTypeEnum.SYSTEM,
        actorId: null,
      });
    } catch (error) {
      this.logger.warn({ err: error }, 'Sold-out archive failed, the next tick retries');
    }
  }
}
