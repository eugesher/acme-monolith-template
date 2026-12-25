import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';

import { CatalogGetProductsCase } from '../application';
import {
  CatalogCacheAdapter,
  CatalogConfigCacheTtlMsDefaultProvider,
  CatalogReadRepository,
} from '../infrastructure';
import { CATALOG_CACHE_PORT, CATALOG_READ_REPOSITORY_PORT } from '../outbound';
import { CatalogController } from '../presentation';

@Module({
  controllers: [CatalogController],
  providers: [
    ApplicationProviderHelper.create(CatalogGetProductsCase, [
      CATALOG_READ_REPOSITORY_PORT,
      CATALOG_CACHE_PORT,
    ]),
    CatalogReadRepository.PROVIDER,
    CatalogCacheAdapter.PROVIDER,
    CatalogConfigCacheTtlMsDefaultProvider,
  ],
})
export class CatalogModule {}
