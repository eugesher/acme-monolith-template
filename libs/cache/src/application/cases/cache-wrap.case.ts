import type { Maybe } from '@acme-libs/toolkit';
import type { ICacheWrapCommand } from '@acme-libs/contracts/cache';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { ICacheStorePort, ICacheTracerPort, ICacheTracerSpanCommand } from '../../outbound';

export class CacheWrapCase {
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(
    private readonly store: ICacheStorePort,
    private readonly tracer: ICacheTracerPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute<T>(command: ICacheWrapCommand<T>): Promise<T> {
    const { key } = command;
    const pending = this.inFlight.get(key) as Maybe<Promise<T>>;

    if (pending) {
      return await pending;
    }

    const promise = this.tracer
      .span({
        name: 'cache.wrap',
        attributes: { 'cache.key': key },
        work: (attributes) => this.readThrough(command, attributes),
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);

    return await promise;
  }

  private async readThrough<T>(
    command: ICacheWrapCommand<T>,
    attributes: ICacheTracerSpanCommand<T>['attributes'],
  ): Promise<T> {
    const { key, ttlMs, compute } = command;
    let cached: Maybe<T>;

    try {
      cached = await this.store.get<T>(key);
    } catch (error) {
      this.logger.warn(
        { err: error, key },
        'Cache read failed, computing the value without caching it',
      );
      attributes['cache.hit'] = false;
      attributes['cache.error'] = 'read';

      return await compute();
    }

    if (cached !== undefined) {
      attributes['cache.hit'] = true;

      return cached;
    }

    attributes['cache.hit'] = false;

    const computedValue = await compute();

    if (computedValue !== undefined && computedValue !== null) {
      try {
        await this.store.set({ key, value: computedValue, ttlMs });
      } catch (error) {
        this.logger.warn({ err: error, key }, 'Cache write failed');
        attributes['cache.error'] = 'write';
      }
    }

    return computedValue;
  }
}
