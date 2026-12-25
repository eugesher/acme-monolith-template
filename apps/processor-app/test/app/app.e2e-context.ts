import { getQueueToken } from '@nestjs/bullmq';
import type { JobSchedulerJson, Queue } from 'bullmq';
import type { Redis } from 'ioredis';

import { AppNameEnum } from '@acme-libs/kernel';
import { CACHE_REDIS_CLIENT_TOKEN, E2EContext } from '@acme-libs/testing';
import { LedgerAppendQueue, ProductStockPostSubtractQueue } from '@acme-core/queues';
import { AppModule } from '@acme-processor/app';
import type { Maybe } from '@acme-libs/toolkit';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';
import type { IProductStockPostSubtractQueuePayload } from '@acme-core/contracts/product-stock';

export class AppE2EContext extends E2EContext {
  private static readonly POLL_INTERVAL_MS = 100;
  private static readonly POLL_ATTEMPTS = 100;

  private _redis: Maybe<Redis>;
  private _ledgerAppendQueue: Maybe<Queue<ILedgerAppendQueuePayload>>;
  private _productStockPostSubtractQueue: Maybe<Queue<IProductStockPostSubtractQueuePayload>>;
  private _productSoldOutArchiveQueue: Maybe<Queue>;
  private _productSoldOutArchiveQueueJobSchedulers: Maybe<JobSchedulerJson[]>;
  private _idempotencyPurgeQueue: Maybe<Queue>;

  public get redis(): Redis {
    this.assertInitialized(this._redis);

    return this._redis;
  }

  public get ledgerAppendQueue(): Queue<ILedgerAppendQueuePayload> {
    this.assertInitialized(this._ledgerAppendQueue);

    return this._ledgerAppendQueue;
  }

  public get productStockPostSubtractQueue(): Queue<IProductStockPostSubtractQueuePayload> {
    this.assertInitialized(this._productStockPostSubtractQueue);

    return this._productStockPostSubtractQueue;
  }

  public get productSoldOutArchiveQueue(): Queue {
    this.assertInitialized(this._productSoldOutArchiveQueue);

    return this._productSoldOutArchiveQueue;
  }

  public get productSoldOutArchiveQueueJobSchedulers(): JobSchedulerJson[] {
    this.assertInitialized(this._productSoldOutArchiveQueueJobSchedulers);

    return this._productSoldOutArchiveQueueJobSchedulers;
  }

  public get idempotencyPurgeQueue(): Queue {
    this.assertInitialized(this._idempotencyPurgeQueue);

    return this._idempotencyPurgeQueue;
  }

  constructor() {
    super(AppModule, AppNameEnum.PROCESSOR_APP);
  }

  public override async init(): Promise<void> {
    await super.init();

    this._redis = this.moduleFixture.get<Redis>(CACHE_REDIS_CLIENT_TOKEN);
    this._ledgerAppendQueue = this.moduleFixture.get<Queue<ILedgerAppendQueuePayload>>(
      getQueueToken(LedgerAppendQueue.NAME),
    );
    this._productStockPostSubtractQueue = this.moduleFixture.get<
      Queue<IProductStockPostSubtractQueuePayload>
    >(getQueueToken(ProductStockPostSubtractQueue.NAME));
    this._productSoldOutArchiveQueue = this.moduleFixture.get<Queue>(
      getQueueToken('product-sold-out-archive'),
    );
    this._idempotencyPurgeQueue = this.moduleFixture.get<Queue>(getQueueToken('idempotency-purge'));

    await this.stopProductSoldOutArchiveSchedule();
  }

  public async waitFor(description: string, settled: () => Promise<boolean>): Promise<void> {
    for (let attempt = 1; attempt <= AppE2EContext.POLL_ATTEMPTS; attempt++) {
      if (await settled()) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, AppE2EContext.POLL_INTERVAL_MS));
    }

    throw new Error(`Timed out waiting for ${description}`);
  }

  public async waitForQueue(queue: Queue): Promise<void> {
    await this.waitFor(`the ${queue.name} queue to drain`, async () => {
      const counts = await queue.getJobCounts();

      return counts.waiting + counts.active + counts.delayed === 0;
    });
  }

  public extractWarnings(): unknown[] {
    return this.extractRootLoggerWarnCalls().map(([details, message]) => {
      const { err, id, attempt, attempts } = details as {
        err: Error;
        id?: string;
        attempt?: number;
        attempts?: number;
      };

      return { message, error: err.message, id, attempt, attempts };
    });
  }

  private async stopProductSoldOutArchiveSchedule(): Promise<void> {
    this._productSoldOutArchiveQueueJobSchedulers =
      await this.productSoldOutArchiveQueue.getJobSchedulers();

    await this.productSoldOutArchiveQueue.removeJobScheduler('product-sold-out-archive');
  }
}
