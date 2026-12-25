import type { ClassProvider, DynamicModule } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { CACHE_PORT, type ICachePort } from '@acme-libs/contracts/cache';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';

import { CacheDelByPrefixCase, CacheGetCase, CacheWrapCase } from '../application';
import { CacheRedisClientProvider, CacheStoreAdapter, CacheTracerAdapter } from '../infrastructure';
import { CACHE_STORE_PORT, CACHE_TRACER_PORT } from '../outbound';
import { CacheFacade } from '../presentation';

export class CacheModule {
  public static forRoot(): DynamicModule {
    return {
      module: CacheModule,
      global: true,
      exports: [CACHE_PORT],
      providers: [
        {
          provide: CACHE_PORT,
          useClass: CacheFacade,
        } satisfies ClassProvider<ICachePort>,
        ApplicationProviderHelper.create(CacheDelByPrefixCase, [
          CACHE_STORE_PORT,
          CACHE_TRACER_PORT,
          LOGGER_PORT,
        ]),
        ApplicationProviderHelper.create(CacheGetCase, [CACHE_STORE_PORT, CACHE_TRACER_PORT]),
        ApplicationProviderHelper.create(CacheWrapCase, [
          CACHE_STORE_PORT,
          CACHE_TRACER_PORT,
          LOGGER_PORT,
        ]),
        CacheStoreAdapter.PROVIDER,
        CacheTracerAdapter.PROVIDER,
        CacheRedisClientProvider.PROVIDER,
      ],
    };
  }
}
