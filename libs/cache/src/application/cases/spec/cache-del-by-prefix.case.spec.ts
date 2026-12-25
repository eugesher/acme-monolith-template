import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { CacheDelByPrefixCase } from '../cache-del-by-prefix.case';
import type { ICacheStorePort, ICacheTracerPort, ICacheTracerSpanCommand } from '../../../outbound';

describe('CacheDelByPrefixCase', () => {
  let store: jest.Mocked<ICacheStorePort>;
  let spans: { name: string; attributes: ICacheTracerSpanCommand<unknown>['attributes'] }[];
  let logger: PinoLoggerMock;
  let delByPrefixCase: CacheDelByPrefixCase;

  beforeEach(() => {
    store = { get: jest.fn(), set: jest.fn(), unlinkByPrefix: jest.fn() };
    store.unlinkByPrefix.mockResolvedValue(2);
    spans = [];
    logger = makePinoLoggerMock();
    delByPrefixCase = new CacheDelByPrefixCase(
      store,
      {
        span: async (command: ICacheTracerSpanCommand<unknown>) => {
          const attributes = { ...command.attributes };

          spans.push({ name: command.name, attributes });

          return await command.work(attributes);
        },
      } as ICacheTracerPort,
      logger,
    );
  });

  describe('execute', () => {
    it('unlinks the keys under the prefix and counts them on the span', async () => {
      const unlinked = await delByPrefixCase.execute('acme:r:1:');

      expect(unlinked).toBe(2);
      expect(store.unlinkByPrefix).toHaveBeenCalledWith('acme:r:1:');
      expect(spans).toEqual([
        {
          name: 'cache.delByPrefix',
          attributes: { 'cache.prefix': 'acme:r:1:', 'cache.keys_unlinked': 2 },
        },
      ]);
    });

    it('logs a failed invalidation and returns 0 instead of failing the caller', async () => {
      const error = new Error('scan failed');

      store.unlinkByPrefix.mockRejectedValue(error);

      const unlinked = await delByPrefixCase.execute('acme:r:1:');

      expect(unlinked).toBe(0);
      expect(logger.warn).toHaveBeenCalledWith(
        { err: error, prefix: 'acme:r:1:' },
        'Cache invalidation failed, entries expire on TTL',
      );

      const [[logged]] = logger.warn.mock.calls as unknown as [[{ err: unknown }]];

      expect(logged.err).toBe(error);
      expect(spans).toEqual([
        {
          name: 'cache.delByPrefix',
          attributes: { 'cache.prefix': 'acme:r:1:', 'cache.error': 'unlink' },
        },
      ]);
    });
  });
});
