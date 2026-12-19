import { Module } from '@nestjs/common';

import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductCoreModule } from '@acme-core/modules/product';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';
import { TagCommonModule } from '@acme-staff/common/modules';

import {
  ProductAccessService,
  ProductArchiveCase,
  ProductCreateCase,
  ProductGetManyCase,
  ProductGetOneCase,
  ProductGetTagsCase,
  ProductPublishCase,
  ProductReplaceTagsCase,
  ProductUpdateCase,
  ProductWriteService,
} from '../application';
import {
  ProductAccessRepository,
  ProductCatalogCacheAdapter,
  ProductConfigOccRetryAttemptsProvider,
  ProductCreateRepository,
  ProductGetManyRepository,
  ProductInventoryCoreAdapter,
  ProductLedgerCoreAdapter,
  ProductLifecycleCoreAdapter,
  ProductReplaceTagsRepository,
  ProductTagCommonAdapter,
  ProductTransactionAdapter,
  ProductWriteRepository,
} from '../infrastructure';
import { ProductController } from './product.controller';

@Module({
  imports: [LedgerCoreModule, TagCommonModule, ProductCoreModule, ProductStockCoreModule],
  controllers: [ProductController],
  providers: [
    ProductArchiveCase,
    ProductCreateCase,
    ProductGetManyCase,
    ProductGetOneCase,
    ProductGetTagsCase,
    ProductPublishCase,
    ProductReplaceTagsCase,
    ProductUpdateCase,
    ProductAccessService,
    ProductWriteService,
    ProductAccessRepository.PROVIDER,
    ProductCreateRepository.PROVIDER,
    ProductGetManyRepository.PROVIDER,
    ProductReplaceTagsRepository.PROVIDER,
    ProductWriteRepository.PROVIDER,
    ProductCatalogCacheAdapter.PROVIDER,
    ProductTagCommonAdapter.PROVIDER,
    ProductInventoryCoreAdapter.PROVIDER,
    ProductLedgerCoreAdapter.PROVIDER,
    ProductLifecycleCoreAdapter.PROVIDER,
    ProductTransactionAdapter.PROVIDER,
    ProductConfigOccRetryAttemptsProvider,
  ],
})
export class ProductModule {}
