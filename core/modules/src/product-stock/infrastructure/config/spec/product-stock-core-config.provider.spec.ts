import {
  ProductStockCoreConfigEnqueueRetryAttemptsProvider,
  ProductStockCoreConfigRedisCommandTimeoutMsProvider,
} from '../product-stock-core-config.provider';
import { PRODUCT_STOCK_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN } from '../tokens/product-stock-core-enqueue-retry-attempts.token';
import { PRODUCT_STOCK_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from '../tokens/product-stock-core-redis-command-timeout-ms.token';

describe('product stock core config providers', () => {
  let getOrThrow: jest.Mock;

  beforeEach(() => {
    getOrThrow = jest.fn().mockReturnValue(7);
  });

  describe('ProductStockCoreConfigEnqueueRetryAttemptsProvider', () => {
    it('provides ENQUEUE_RETRY_ATTEMPTS under the product stock core token', () => {
      const value = ProductStockCoreConfigEnqueueRetryAttemptsProvider.useFactory({ getOrThrow });

      expect(ProductStockCoreConfigEnqueueRetryAttemptsProvider.provide).toBe(
        PRODUCT_STOCK_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN,
      );
      expect(value).toBe(7);
      expect(getOrThrow).toHaveBeenCalledWith('ENQUEUE_RETRY_ATTEMPTS');
    });
  });

  describe('ProductStockCoreConfigRedisCommandTimeoutMsProvider', () => {
    it('provides REDIS_COMMAND_TIMEOUT_MS under the product stock core token', () => {
      const value = ProductStockCoreConfigRedisCommandTimeoutMsProvider.useFactory({ getOrThrow });

      expect(ProductStockCoreConfigRedisCommandTimeoutMsProvider.provide).toBe(
        PRODUCT_STOCK_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN,
      );
      expect(value).toBe(7);
      expect(getOrThrow).toHaveBeenCalledWith('REDIS_COMMAND_TIMEOUT_MS');
    });
  });
});
