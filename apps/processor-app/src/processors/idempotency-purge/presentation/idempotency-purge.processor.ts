import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { IDEMPOTENCY_CORE_PORT, type IIdempotencyCorePort } from '@acme-core/contracts/idempotency';

import { IdempotencyPurgeQueue, type IIdempotencyPurgeQueuePayload } from '../queues';
import { IDEMPOTENCY_PURGE_IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES_TOKEN } from './config/tokens/idempotency-purge-idempotency-in-flight-ttl-minutes.token';
import { IDEMPOTENCY_PURGE_IDEMPOTENCY_KEY_TTL_HOURS_TOKEN } from './config/tokens/idempotency-purge-idempotency-key-ttl-hours.token';

@Processor(IdempotencyPurgeQueue.NAME)
export class IdempotencyPurgeProcessor extends WorkerHost implements OnApplicationBootstrap {
  private static readonly PATTERN = '*/5 * * * *';

  constructor(
    @InjectQueue(IdempotencyPurgeQueue.NAME)
    private readonly queue: Queue<IIdempotencyPurgeQueuePayload>,
    @Inject(IDEMPOTENCY_CORE_PORT)
    private readonly idempotency: IIdempotencyCorePort,
    @Inject(IDEMPOTENCY_PURGE_IDEMPOTENCY_KEY_TTL_HOURS_TOKEN)
    private readonly ttlHours: number,
    @Inject(IDEMPOTENCY_PURGE_IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES_TOKEN)
    private readonly inFlightTtlMinutes: number,
    @InjectPinoLogger(IdempotencyPurgeProcessor.name)
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  public async onApplicationBootstrap(): Promise<void> {
    await CorrelationContextHelper.run(() => this.schedule());
  }

  public async process(): Promise<void> {
    await CorrelationContextHelper.run(() => this.purge());
  }

  private async schedule(): Promise<void> {
    const pattern = IdempotencyPurgeProcessor.PATTERN;

    await this.queue.upsertJobScheduler(
      IdempotencyPurgeQueue.NAME,
      { pattern },
      { name: IdempotencyPurgeQueue.NAME },
    );

    this.logger.info({ pattern }, 'Idempotency purge scheduled');
  }

  private async purge(): Promise<void> {
    const { ttlHours, inFlightTtlMinutes } = this;

    try {
      await this.idempotency.purge({ ttlHours, inFlightTtlMinutes });
    } catch (error) {
      this.logger.warn({ err: error }, 'Idempotency purge failed, the next tick retries');
    }
  }
}
