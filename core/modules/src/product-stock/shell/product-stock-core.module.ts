import { Module, type ClassProvider } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductStockPostSubtractQueue } from '@acme-core/queues';
import {
  PRODUCT_STOCK_CORE_PORT,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import {
  ProductStockCoreAddCase,
  ProductStockCoreLockIsInStockCase,
  ProductStockCoreSubtractCase,
} from '../application';
import {
  ProductStockCoreConfigEnqueueRetryAttemptsProvider,
  ProductStockCoreConfigRedisCommandTimeoutMsProvider,
  ProductStockCoreLedgerCoreAdapter,
  ProductStockCorePostSubtractQueueAdapter,
  ProductStockCoreRepository,
} from '../infrastructure';
import {
  PRODUCT_STOCK_CORE_LEDGER_PORT,
  PRODUCT_STOCK_CORE_POST_SUBTRACT_PORT,
  PRODUCT_STOCK_CORE_REPOSITORY_PORT,
} from '../outbound';
import { ProductStockCoreFacade } from '../presentation';

@Module({
  imports: [LedgerCoreModule, ProductStockPostSubtractQueue.register()],
  exports: [PRODUCT_STOCK_CORE_PORT],
  providers: [
    {
      provide: PRODUCT_STOCK_CORE_PORT,
      useClass: ProductStockCoreFacade,
    } satisfies ClassProvider<IProductStockCorePort>,
    ApplicationProviderHelper.create(ProductStockCoreAddCase, [
      PRODUCT_STOCK_CORE_REPOSITORY_PORT,
      PRODUCT_STOCK_CORE_LEDGER_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductStockCoreLockIsInStockCase, [
      PRODUCT_STOCK_CORE_REPOSITORY_PORT,
    ]),
    ApplicationProviderHelper.create(ProductStockCoreSubtractCase, [
      PRODUCT_STOCK_CORE_REPOSITORY_PORT,
      PRODUCT_STOCK_CORE_POST_SUBTRACT_PORT,
      TRANSACTION_PORT,
    ]),
    ProductStockCoreRepository.PROVIDER,
    ProductStockCoreLedgerCoreAdapter.PROVIDER,
    ProductStockCorePostSubtractQueueAdapter.PROVIDER,
    ProductStockCoreConfigEnqueueRetryAttemptsProvider,
    ProductStockCoreConfigRedisCommandTimeoutMsProvider,
  ],
})
export class ProductStockCoreModule {}
