import { Module } from '@nestjs/common';

import { CatalogGetProductsCase } from '../application';
import {
  CatalogCacheAdapter,
  CatalogConfigCacheTtlMsDefaultProvider,
  CatalogGetProductsRepository,
} from '../infrastructure';
import { CatalogController } from './catalog.controller';

@Module({
  controllers: [CatalogController],
  providers: [
    CatalogGetProductsCase,
    CatalogGetProductsRepository.PROVIDER,
    CatalogCacheAdapter.PROVIDER,
    CatalogConfigCacheTtlMsDefaultProvider,
  ],
})
export class CatalogModule {}
