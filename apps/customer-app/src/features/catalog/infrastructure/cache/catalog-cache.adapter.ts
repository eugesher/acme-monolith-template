import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { CACHE_PORT, type ICachePort } from '@acme-libs/contracts/cache';
import { PRODUCT_CORE_CATALOG_CACHE_KEYS } from '@acme-core/contracts/product';
import type { IPage } from '@acme-libs/toolkit';

import {
  CATALOG_CACHE_PORT,
  type ICatalogCachePort,
  type ICatalogCacheReadCommand,
  type ICatalogProductView,
} from '../../outbound';
import { CATALOG_CACHE_TTL_MS_DEFAULT_TOKEN } from '../config/tokens/catalog-cache-ttl-ms-default.token';

@Injectable()
export class CatalogCacheAdapter implements ICatalogCachePort {
  public static readonly PROVIDER: ClassProvider<ICatalogCachePort> = {
    provide: CATALOG_CACHE_PORT,
    useClass: CatalogCacheAdapter,
  };

  constructor(
    @Inject(CACHE_PORT)
    private readonly cache: ICachePort,
    @Inject(CATALOG_CACHE_TTL_MS_DEFAULT_TOKEN)
    private readonly ttlMs: number,
  ) {}

  public async read(command: ICatalogCacheReadCommand): Promise<IPage<ICatalogProductView>> {
    const { page, limit, compute } = command;
    const { ttlMs } = this;
    const key = PRODUCT_CORE_CATALOG_CACHE_KEYS.page(page, limit);

    return await this.cache.wrap({ key, ttlMs, compute });
  }
}
