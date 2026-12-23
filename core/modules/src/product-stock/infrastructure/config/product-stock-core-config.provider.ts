import type { FactoryProvider } from '@nestjs/common';

import { ConfigValueProvider } from '@acme-libs/config';

import { PRODUCT_STOCK_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN } from './tokens/product-stock-core-enqueue-retry-attempts.token';
import { PRODUCT_STOCK_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from './tokens/product-stock-core-redis-command-timeout-ms.token';

export const ProductStockCoreConfigEnqueueRetryAttemptsProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: PRODUCT_STOCK_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN,
    configProperty: 'ENQUEUE_RETRY_ATTEMPTS',
  });

export const ProductStockCoreConfigRedisCommandTimeoutMsProvider: FactoryProvider<number> =
  ConfigValueProvider.provide({
    injectionToken: PRODUCT_STOCK_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN,
    configProperty: 'REDIS_COMMAND_TIMEOUT_MS',
  });
