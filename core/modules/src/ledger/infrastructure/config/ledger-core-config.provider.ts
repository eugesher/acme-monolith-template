import type { FactoryProvider } from '@nestjs/common';

import { ConfigValueProvider } from '@acme-libs/config';

import { LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN } from './tokens/ledger-core-enqueue-retry-attempts.token';
import { LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from './tokens/ledger-core-redis-command-timeout-ms.token';

export const LedgerCoreConfigEnqueueRetryAttemptsProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN,
    configProperty: 'ENQUEUE_RETRY_ATTEMPTS',
  });

export const LedgerCoreConfigRedisCommandTimeoutMsProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN,
    configProperty: 'REDIS_COMMAND_TIMEOUT_MS',
  });
