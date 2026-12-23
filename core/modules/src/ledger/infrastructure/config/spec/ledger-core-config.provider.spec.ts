import {
  LedgerCoreConfigEnqueueRetryAttemptsProvider,
  LedgerCoreConfigRedisCommandTimeoutMsProvider,
} from '../ledger-core-config.provider';
import { LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN } from '../tokens/ledger-core-enqueue-retry-attempts.token';
import { LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from '../tokens/ledger-core-redis-command-timeout-ms.token';

describe('ledger core config providers', () => {
  let getOrThrow: jest.Mock;

  beforeEach(() => {
    getOrThrow = jest.fn().mockReturnValue(7);
  });

  describe('LedgerCoreConfigEnqueueRetryAttemptsProvider', () => {
    it('provides ENQUEUE_RETRY_ATTEMPTS under the ledger core token', () => {
      const value = LedgerCoreConfigEnqueueRetryAttemptsProvider.useFactory({ getOrThrow });

      expect(LedgerCoreConfigEnqueueRetryAttemptsProvider.provide).toBe(
        LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN,
      );
      expect(value).toBe(7);
      expect(getOrThrow).toHaveBeenCalledWith('ENQUEUE_RETRY_ATTEMPTS');
    });
  });

  describe('LedgerCoreConfigRedisCommandTimeoutMsProvider', () => {
    it('provides REDIS_COMMAND_TIMEOUT_MS under the ledger core token', () => {
      const value = LedgerCoreConfigRedisCommandTimeoutMsProvider.useFactory({ getOrThrow });

      expect(LedgerCoreConfigRedisCommandTimeoutMsProvider.provide).toBe(
        LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN,
      );
      expect(value).toBe(7);
      expect(getOrThrow).toHaveBeenCalledWith('REDIS_COMMAND_TIMEOUT_MS');
    });
  });
});
