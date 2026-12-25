import type { Redis } from 'ioredis';

import { CacheStoreAdapter } from '../cache-store.adapter';

describe('CacheStoreAdapter', () => {
  let redis: {
    status: string;
    get: jest.Mock;
    set: jest.Mock;
    scan: jest.Mock;
    unlink: jest.Mock;
    quit: jest.Mock;
    disconnect: jest.Mock;
  };
  let store: CacheStoreAdapter;

  beforeEach(() => {
    redis = {
      status: 'ready',
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      scan: jest.fn().mockResolvedValue(['0', []]),
      unlink: jest.fn().mockResolvedValue(0),
      quit: jest.fn().mockResolvedValue('OK'),
      disconnect: jest.fn(),
    };
    store = new CacheStoreAdapter(redis as unknown as Redis);
  });

  describe('get', () => {
    it('returns undefined on a miss', async () => {
      const value = await store.get('k');

      expect(value).toBeUndefined();
      expect(redis.get).toHaveBeenCalledWith('k');
    });

    it('returns the parsed value on a hit', async () => {
      redis.get.mockResolvedValue('{"a":1}');

      const value = await store.get('k');

      expect(value).toEqual({ a: 1 });
    });

    it('treats a cached null as a miss', async () => {
      redis.get.mockResolvedValue('null');

      const value = await store.get('k');

      expect(value).toBeUndefined();
    });

    it('lets a stored value that is not JSON reject', async () => {
      redis.get.mockResolvedValue('{"a":');

      await expect(store.get('k')).rejects.toThrow(SyntaxError);
    });
  });

  describe('set', () => {
    it('stores the value as JSON with the TTL in milliseconds', async () => {
      await store.set({ key: 'k', value: { a: 1 }, ttlMs: 60_000 });

      expect(redis.set).toHaveBeenCalledWith('k', '{"a":1}', 'PX', 60_000);
    });

    it('lets a failed write reject', async () => {
      redis.set.mockRejectedValue(new Error('set failed'));

      await expect(store.set({ key: 'k', value: { a: 1 }, ttlMs: 60_000 })).rejects.toThrow(
        'set failed',
      );
    });
  });

  describe('unlinkByPrefix', () => {
    it('scans the keys under the prefix and unlinks them', async () => {
      redis.scan.mockResolvedValue(['0', ['acme:r:1:a', 'acme:r:1:b']]);
      redis.unlink.mockResolvedValue(2);

      const unlinked = await store.unlinkByPrefix('acme:r:1:');

      expect(unlinked).toBe(2);
      expect(redis.scan).toHaveBeenCalledWith('0', 'MATCH', 'acme:r:1:*', 'COUNT', 100);
      expect(redis.unlink).toHaveBeenCalledWith('acme:r:1:a', 'acme:r:1:b');
    });

    it('follows the scan cursor until it comes back to 0', async () => {
      redis.scan
        .mockResolvedValueOnce(['7', ['acme:r:1:a']])
        .mockResolvedValueOnce(['0', ['acme:r:1:b']]);
      redis.unlink.mockResolvedValue(1);

      const unlinked = await store.unlinkByPrefix('acme:r:1:');

      expect(unlinked).toBe(2);
      expect(redis.scan).toHaveBeenNthCalledWith(2, '7', 'MATCH', 'acme:r:1:*', 'COUNT', 100);
    });

    it('does not unlink an empty scan page', async () => {
      const unlinked = await store.unlinkByPrefix('acme:r:1:');

      expect(unlinked).toBe(0);
      expect(redis.unlink).not.toHaveBeenCalled();
    });

    it('lets a failed scan reject', async () => {
      redis.scan.mockRejectedValue(new Error('scan failed'));

      await expect(store.unlinkByPrefix('acme:r:1:')).rejects.toThrow('scan failed');
    });
  });

  describe('onApplicationShutdown', () => {
    it('quits gracefully when the connection is ready', async () => {
      await store.onApplicationShutdown();

      expect(redis.quit).toHaveBeenCalledTimes(1);
      expect(redis.disconnect).not.toHaveBeenCalled();
    });

    it.each(['connecting', 'reconnecting', 'wait'])(
      'disconnects at once when the connection is %s, instead of queuing QUIT forever',
      async (status) => {
        redis.status = status;

        await store.onApplicationShutdown();

        expect(redis.disconnect).toHaveBeenCalledTimes(1);
        expect(redis.quit).not.toHaveBeenCalled();
      },
    );

    it('quits once when the hook is called again before the socket closes', async () => {
      await Promise.all([store.onApplicationShutdown(), store.onApplicationShutdown()]);

      expect(redis.quit).toHaveBeenCalledTimes(1);
      expect(redis.disconnect).not.toHaveBeenCalled();
    });

    it('leaves an ended connection alone, so it leaves no disconnect timer', async () => {
      redis.status = 'end';

      await store.onApplicationShutdown();

      expect(redis.quit).not.toHaveBeenCalled();
      expect(redis.disconnect).not.toHaveBeenCalled();
    });
  });
});
