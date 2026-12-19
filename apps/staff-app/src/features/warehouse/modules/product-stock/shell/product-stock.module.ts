import { Module } from '@nestjs/common';

import { IdempotencyCoreModule } from '@acme-core/modules/idempotency';
import { LedgerCoreModule } from '@acme-core/modules/ledger';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';

import { ProductStockAddCase, ProductStockGetOneCase } from '../application';
import {
  ProductStockAddRepository,
  ProductStockGetOneRepository,
  ProductStockIdempotencyCoreAdapter,
  ProductStockInventoryCoreAdapter,
  ProductStockLedgerCoreAdapter,
  ProductStockTransactionAdapter,
} from '../infrastructure';
import { ProductStockController } from './product-stock.controller';

@Module({
  imports: [LedgerCoreModule, IdempotencyCoreModule, ProductStockCoreModule],
  controllers: [ProductStockController],
  providers: [
    ProductStockAddCase,
    ProductStockGetOneCase,
    ProductStockAddRepository.PROVIDER,
    ProductStockGetOneRepository.PROVIDER,
    ProductStockIdempotencyCoreAdapter.PROVIDER,
    ProductStockInventoryCoreAdapter.PROVIDER,
    ProductStockLedgerCoreAdapter.PROVIDER,
    ProductStockTransactionAdapter.PROVIDER,
  ],
})
export class ProductStockModule {}
