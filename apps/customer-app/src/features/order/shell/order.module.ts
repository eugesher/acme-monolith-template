import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { IdempotencyCoreModule } from '@acme-core/modules/idempotency';
import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductCoreModule } from '@acme-core/modules/product';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';
import { IDEMPOTENCY_CORE_PORT } from '@acme-core/contracts/idempotency';
import { PRODUCT_CORE_PORT } from '@acme-core/contracts/product';

import { OrderGetDetailsCase, OrderGetListCase, OrderPlaceCase } from '../application';
import {
  OrderLedgerCoreAdapter,
  OrderReadRepository,
  OrderRepository,
  OrderStockCoreAdapter,
} from '../infrastructure';
import {
  ORDER_LEDGER_PORT,
  ORDER_READ_REPOSITORY_PORT,
  ORDER_REPOSITORY_PORT,
  ORDER_STOCK_PORT,
} from '../outbound';
import { OrderController } from '../presentation';

@Module({
  imports: [IdempotencyCoreModule, LedgerCoreModule, ProductCoreModule, ProductStockCoreModule],
  controllers: [OrderController],
  providers: [
    ApplicationProviderHelper.create(OrderGetDetailsCase, [ORDER_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(OrderGetListCase, [ORDER_READ_REPOSITORY_PORT]),
    ApplicationProviderHelper.create(OrderPlaceCase, [
      ORDER_REPOSITORY_PORT,
      ORDER_READ_REPOSITORY_PORT,
      IDEMPOTENCY_CORE_PORT,
      ORDER_LEDGER_PORT,
      PRODUCT_CORE_PORT,
      ORDER_STOCK_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    OrderReadRepository.PROVIDER,
    OrderRepository.PROVIDER,
    OrderLedgerCoreAdapter.PROVIDER,
    OrderStockCoreAdapter.PROVIDER,
  ],
})
export class OrderModule {}
