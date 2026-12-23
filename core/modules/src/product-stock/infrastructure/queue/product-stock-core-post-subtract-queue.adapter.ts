import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, type ClassProvider } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { DeadlineHelper, ReplayRetryHelper } from '@acme-libs/toolkit';
import { ProductStockPostSubtractQueue } from '@acme-core/queues';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

import {
  PRODUCT_STOCK_CORE_POST_SUBTRACT_PORT,
  type IProductStockCorePostSubtractAnnounceCommand,
  type IProductStockCorePostSubtractPort,
} from '../../outbound';
import { PRODUCT_STOCK_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN } from '../config/tokens/product-stock-core-enqueue-retry-attempts.token';
import { PRODUCT_STOCK_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from '../config/tokens/product-stock-core-redis-command-timeout-ms.token';

@Injectable()
export class ProductStockCorePostSubtractQueueAdapter implements IProductStockCorePostSubtractPort {
  public static readonly PROVIDER: ClassProvider<IProductStockCorePostSubtractPort> = {
    provide: PRODUCT_STOCK_CORE_POST_SUBTRACT_PORT,
    useClass: ProductStockCorePostSubtractQueueAdapter,
  };

  constructor(
    @InjectQueue(ProductStockPostSubtractQueue.NAME)
    private readonly queue: Queue<IProductStockPostSubtractQueuePayload>,
    @Inject(PRODUCT_STOCK_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN)
    private readonly enqueueRetryAttempts: number,
    @Inject(PRODUCT_STOCK_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN)
    private readonly enqueueTimeoutMs: number,
    @InjectPinoLogger(ProductStockCorePostSubtractQueueAdapter.name)
    private readonly logger: PinoLogger,
  ) {}

  public async announce(command: IProductStockCorePostSubtractAnnounceCommand): Promise<void> {
    const { productIds, actorType, actorId } = command;
    const correlationId = CorrelationContextHelper.current(
      ProductStockCorePostSubtractQueueAdapter.name,
    );
    const payload = { productIds: [...productIds], actorType, actorId, correlationId };

    await ReplayRetryHelper.run(() => this.add(payload), {
      maxAttempts: this.enqueueRetryAttempts,
      logger: this.logger,
      correlationId,
      label: 'Post-subtract enqueue',
      context: { products: productIds.map((id) => ({ id })), actorType, actorId },
      replayMessage:
        'Post-subtract enqueue failed permanently: the out-of-stock check of these products did not run, replay it',
    });
  }

  private async add(payload: IProductStockPostSubtractQueuePayload): Promise<void> {
    await DeadlineHelper.race(() => this.queue.add(ProductStockPostSubtractQueue.NAME, payload), {
      timeoutMs: this.enqueueTimeoutMs,
      message: `Enqueue timed out after ${this.enqueueTimeoutMs} ms`,
    });
  }
}
