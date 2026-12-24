import type { FactoryProvider } from '@nestjs/common';

import { ConfigValueProvider } from '@acme-libs/config';

import { IDEMPOTENCY_PURGE_IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES_TOKEN } from './tokens/idempotency-purge-idempotency-in-flight-ttl-minutes.token';
import { IDEMPOTENCY_PURGE_IDEMPOTENCY_KEY_TTL_HOURS_TOKEN } from './tokens/idempotency-purge-idempotency-key-ttl-hours.token';

export const IdempotencyPurgeConfigIdempotencyInFlightTtlMinutesProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: IDEMPOTENCY_PURGE_IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES_TOKEN,
    configProperty: 'IDEMPOTENCY_IN_FLIGHT_TTL_MINUTES',
  });

export const IdempotencyPurgeConfigIdempotencyKeyTtlHoursProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: IDEMPOTENCY_PURGE_IDEMPOTENCY_KEY_TTL_HOURS_TOKEN,
    configProperty: 'IDEMPOTENCY_KEY_TTL_HOURS',
  });
