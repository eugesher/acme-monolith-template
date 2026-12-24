import { Module } from '@nestjs/common';

import { ProductCoreModule } from '@acme-core/modules/product';

import { ProductSoldOutArchiveProcessor } from '../presentation';
import { ProductSoldOutArchiveQueue } from '../queues';

@Module({
  imports: [ProductSoldOutArchiveQueue.register(), ProductCoreModule],
  providers: [ProductSoldOutArchiveProcessor],
})
export class ProductSoldOutArchiveModule {}
