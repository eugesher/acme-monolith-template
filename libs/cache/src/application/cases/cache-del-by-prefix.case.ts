import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { ICacheStorePort, ICacheTracerPort } from '../../outbound';

export class CacheDelByPrefixCase {
  constructor(
    private readonly store: ICacheStorePort,
    private readonly tracer: ICacheTracerPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(prefix: string): Promise<number> {
    return await this.tracer.span({
      name: 'cache.delByPrefix',
      attributes: { 'cache.prefix': prefix },
      work: async (attributes) => {
        try {
          const unlinked = await this.store.unlinkByPrefix(prefix);

          attributes['cache.keys_unlinked'] = unlinked;

          return unlinked;
        } catch (error) {
          this.logger.warn(
            { err: error, prefix },
            'Cache invalidation failed, entries expire on TTL',
          );
          attributes['cache.error'] = 'unlink';

          return 0;
        }
      },
    });
  }
}
