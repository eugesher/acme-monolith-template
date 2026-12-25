import { Module } from '@nestjs/common';

import { IdempotencyCoreModule } from '@acme-core/modules/idempotency';

import {
  IdempotencyPurgeConfigIdempotencyInFlightTtlMinutesProvider,
  IdempotencyPurgeConfigIdempotencyKeyTtlHoursProvider,
  IdempotencyPurgeProcessor,
} from '../presentation';
import { IdempotencyPurgeQueue } from '../queues';

@Module({
  imports: [IdempotencyPurgeQueue.register(), IdempotencyCoreModule],
  providers: [
    IdempotencyPurgeProcessor,
    IdempotencyPurgeConfigIdempotencyInFlightTtlMinutesProvider,
    IdempotencyPurgeConfigIdempotencyKeyTtlHoursProvider,
  ],
})
export class IdempotencyPurgeModule {}
