import { Module } from '@nestjs/common';

import { IdempotencyCoreModule } from '@acme-core/modules/idempotency';
import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';

import { OrderGetDetailsCase, OrderGetListCase, OrderPlaceCase } from '../application';
import {
  OrderGetDetailsRepository,
  OrderGetListRepository,
  OrderIdempotencyCoreAdapter,
  OrderInventoryCoreAdapter,
  OrderLedgerCoreAdapter,
  OrderPlaceRepository,
  OrderTransactionAdapter,
} from '../infrastructure';
import { OrderController } from './order.controller';

@Module({
  imports: [LedgerCoreModule, IdempotencyCoreModule, ProductStockCoreModule],
  controllers: [OrderController],
  providers: [
    OrderGetDetailsCase,
    OrderGetListCase,
    OrderPlaceCase,
    OrderGetDetailsRepository.PROVIDER,
    OrderGetListRepository.PROVIDER,
    OrderPlaceRepository.PROVIDER,
    OrderIdempotencyCoreAdapter.PROVIDER,
    OrderInventoryCoreAdapter.PROVIDER,
    OrderLedgerCoreAdapter.PROVIDER,
    OrderTransactionAdapter.PROVIDER,
  ],
})
export class OrderModule {}
