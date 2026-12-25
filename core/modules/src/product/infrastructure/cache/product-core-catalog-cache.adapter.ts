import { Inject, Injectable, type ClassProvider } from '@nestjs/common';

import { CACHE_PORT, type ICachePort } from '@acme-libs/contracts/cache';
import { PRODUCT_CORE_CATALOG_CACHE_KEYS } from '@acme-core/contracts/product';

import { PRODUCT_CORE_CATALOG_CACHE_PORT, type IProductCoreCatalogCachePort } from '../../outbound';

@Injectable()
export class ProductCoreCatalogCacheAdapter implements IProductCoreCatalogCachePort {
  public static readonly PROVIDER: ClassProvider<IProductCoreCatalogCachePort> = {
    provide: PRODUCT_CORE_CATALOG_CACHE_PORT,
    useClass: ProductCoreCatalogCacheAdapter,
  };

  constructor(
    @Inject(CACHE_PORT)
    private readonly cache: ICachePort,
  ) {}

  public async invalidate(): Promise<void> {
    const prefix = PRODUCT_CORE_CATALOG_CACHE_KEYS.prefix();

    await this.cache.delByPrefix(prefix);
  }
}
