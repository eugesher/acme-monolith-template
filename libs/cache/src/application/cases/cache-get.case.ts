import type { Maybe } from '@acme-libs/toolkit';

import type { ICacheStorePort, ICacheTracerPort } from '../../outbound';

export class CacheGetCase {
  constructor(
    private readonly store: ICacheStorePort,
    private readonly tracer: ICacheTracerPort,
  ) {}

  public async execute<T>(key: string): Promise<Maybe<T>> {
    return await this.tracer.span({
      name: 'cache.get',
      attributes: { 'cache.key': key },
      work: async (attributes) => {
        const cachedValue = await this.store.get<T>(key);

        attributes['cache.hit'] = cachedValue !== undefined;

        return cachedValue;
      },
    });
  }
}
