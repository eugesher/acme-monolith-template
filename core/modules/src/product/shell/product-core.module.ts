import { Module, type ClassProvider } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';
import { PRODUCT_CORE_PORT, type IProductCorePort } from '@acme-core/contracts/product';
import { PRODUCT_STOCK_CORE_PORT } from '@acme-core/contracts/product-stock';

import {
  ProductCoreArchiveCase,
  ProductCoreArchiveService,
  ProductCoreArchiveSoldOutCase,
  ProductCoreCreateCase,
  ProductCoreLockOnSaleCase,
  ProductCorePublishCase,
  ProductCoreUpdateCase,
  ProductCoreWriteService,
} from '../application';
import {
  ProductCoreCatalogCacheAdapter,
  ProductCoreLedgerCoreAdapter,
  ProductCoreReadRepository,
  ProductCoreRepository,
} from '../infrastructure';
import {
  PRODUCT_CORE_CATALOG_CACHE_PORT,
  PRODUCT_CORE_LEDGER_PORT,
  PRODUCT_CORE_READ_REPOSITORY_PORT,
  PRODUCT_CORE_REPOSITORY_PORT,
} from '../outbound';
import { ProductCoreFacade } from '../presentation';

@Module({
  imports: [LedgerCoreModule, ProductStockCoreModule],
  exports: [PRODUCT_CORE_PORT],
  providers: [
    {
      provide: PRODUCT_CORE_PORT,
      useClass: ProductCoreFacade,
    } satisfies ClassProvider<IProductCorePort>,
    ApplicationProviderHelper.create(ProductCoreArchiveCase, [
      ProductCoreArchiveService,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductCoreArchiveSoldOutCase, [
      ProductCoreArchiveService,
      PRODUCT_CORE_READ_REPOSITORY_PORT,
      PRODUCT_STOCK_CORE_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductCoreCreateCase, [
      PRODUCT_CORE_REPOSITORY_PORT,
      PRODUCT_CORE_LEDGER_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductCoreLockOnSaleCase, [PRODUCT_CORE_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(ProductCorePublishCase, [
      ProductCoreWriteService,
      PRODUCT_CORE_CATALOG_CACHE_PORT,
      PRODUCT_CORE_LEDGER_PORT,
      PRODUCT_STOCK_CORE_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductCoreUpdateCase, [
      ProductCoreWriteService,
      PRODUCT_CORE_CATALOG_CACHE_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductCoreArchiveService, [
      ProductCoreWriteService,
      PRODUCT_CORE_CATALOG_CACHE_PORT,
      PRODUCT_CORE_LEDGER_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductCoreWriteService, [
      PRODUCT_CORE_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ProductCoreReadRepository.PROVIDER,
    ProductCoreRepository.PROVIDER,
    ProductCoreCatalogCacheAdapter.PROVIDER,
    ProductCoreLedgerCoreAdapter.PROVIDER,
  ],
})
export class ProductCoreModule {}
