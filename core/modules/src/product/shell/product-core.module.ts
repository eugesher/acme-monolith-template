import { Module, type ClassProvider } from '@nestjs/common';

import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { PRODUCT_CORE_PORT, type IProductCorePort } from '@acme-core/contracts/product';

import { ProductCoreArchiveCase, ProductCoreLockOnSaleCase } from '../application';
import {
  ProductCoreArchiveRepository,
  ProductCoreCatalogCacheAdapter,
  ProductCoreLedgerCoreAdapter,
  ProductCoreLockOnSaleRepository,
  ProductCoreTransactionAdapter,
} from '../infrastructure';
import { ProductCoreFacade } from './product-core.facade';

@Module({
  imports: [LedgerCoreModule],
  exports: [PRODUCT_CORE_PORT],
  providers: [
    {
      provide: PRODUCT_CORE_PORT,
      useClass: ProductCoreFacade,
    } satisfies ClassProvider<IProductCorePort>,
    ProductCoreArchiveCase,
    ProductCoreLockOnSaleCase,
    ProductCoreArchiveRepository.PROVIDER,
    ProductCoreLockOnSaleRepository.PROVIDER,
    ProductCoreCatalogCacheAdapter.PROVIDER,
    ProductCoreLedgerCoreAdapter.PROVIDER,
    ProductCoreTransactionAdapter.PROVIDER,
  ],
})
export class ProductCoreModule {}
