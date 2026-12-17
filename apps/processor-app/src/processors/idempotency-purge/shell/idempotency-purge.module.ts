import { Module } from '@nestjs/common';

import { IdempotencyPurgeProcessCase, IdempotencyPurgeScheduleCase } from '../application';
import {
  IdempotencyPurgeConfigIdempotencyInFlightTtlMinutesProvider,
  IdempotencyPurgeConfigIdempotencyKeyTtlHoursProvider,
  IdempotencyPurgeProcessRepository,
  IdempotencyPurgeScheduleQueueAdapter,
} from '../infrastructure';
import { IdempotencyPurgeQueue } from '../queues';
import { IdempotencyPurgeProcessor } from './idempotency-purge.processor';

@Module({
  imports: [IdempotencyPurgeQueue.register()],
  providers: [
    IdempotencyPurgeProcessor,
    IdempotencyPurgeProcessCase,
    IdempotencyPurgeScheduleCase,
    IdempotencyPurgeProcessRepository.PROVIDER,
    IdempotencyPurgeScheduleQueueAdapter.PROVIDER,
    IdempotencyPurgeConfigIdempotencyInFlightTtlMinutesProvider,
    IdempotencyPurgeConfigIdempotencyKeyTtlHoursProvider,
  ],
})
export class IdempotencyPurgeModule {}
