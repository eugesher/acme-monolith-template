import { Module } from '@nestjs/common';

import { ProductCoreModule } from '@acme-core/modules/product';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';

import {
  ProductSoldOutArchiveProcessCase,
  ProductSoldOutArchiveScheduleCase,
} from '../application';
import {
  ProductSoldOutArchiveInventoryCoreAdapter,
  ProductSoldOutArchiveLifecycleCoreAdapter,
  ProductSoldOutArchiveProcessRepository,
  ProductSoldOutArchiveScheduleQueueAdapter,
  ProductSoldOutArchiveTransactionAdapter,
} from '../infrastructure';
import { ProductSoldOutArchiveQueue } from '../queues';
import { ProductSoldOutArchiveProcessor } from './product-sold-out-archive.processor';

@Module({
  imports: [ProductSoldOutArchiveQueue.register(), ProductCoreModule, ProductStockCoreModule],
  providers: [
    ProductSoldOutArchiveProcessor,
    ProductSoldOutArchiveProcessCase,
    ProductSoldOutArchiveScheduleCase,
    ProductSoldOutArchiveProcessRepository.PROVIDER,
    ProductSoldOutArchiveInventoryCoreAdapter.PROVIDER,
    ProductSoldOutArchiveLifecycleCoreAdapter.PROVIDER,
    ProductSoldOutArchiveScheduleQueueAdapter.PROVIDER,
    ProductSoldOutArchiveTransactionAdapter.PROVIDER,
  ],
})
export class ProductSoldOutArchiveModule {}
