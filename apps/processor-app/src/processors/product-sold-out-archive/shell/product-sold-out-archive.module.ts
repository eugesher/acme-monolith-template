import { Module } from '@nestjs/common';

import { ProductCoreModule } from '@acme-core/modules/product';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';

import {
  ProductSoldOutArchiveProcessCase,
  ProductSoldOutArchiveScheduleCase,
} from '../application';
import {
  ProductSoldOutArchiveOnHandCoreAdapter,
  ProductSoldOutArchiveProcessRepository,
  ProductSoldOutArchiveProductCoreAdapter,
  ProductSoldOutArchiveScheduleQueueAdapter,
  ProductSoldOutArchiveTransactionAdapter,
} from '../infrastructure';
import { ProductSoldOutArchiveQueue } from '../queues';
import { ProductSoldOutArchiveProcessor } from './product-sold-out-archive.processor';

@Module({
  imports: [ProductSoldOutArchiveQueue.register(), ProductCoreModule, ProductStockCoreModule],
  providers: [
    ProductSoldOutArchiveProcessor,
    ProductSoldOutArchiveScheduleCase,
    ProductSoldOutArchiveProcessCase,
    ProductSoldOutArchiveProcessRepository.PROVIDER,
    ProductSoldOutArchiveOnHandCoreAdapter.PROVIDER,
    ProductSoldOutArchiveProductCoreAdapter.PROVIDER,
    ProductSoldOutArchiveTransactionAdapter.PROVIDER,
    ProductSoldOutArchiveScheduleQueueAdapter.PROVIDER,
  ],
})
export class ProductSoldOutArchiveModule {}
