import { Module } from '@nestjs/common';

import { ProductCoreModule } from '@acme-core/modules/product';
import { ProductStockPostSubtractQueue } from '@acme-core/queues';

import { ProductStockPostSubtractProcessor } from '../presentation';

@Module({
  imports: [ProductStockPostSubtractQueue.register(), ProductCoreModule],
  providers: [ProductStockPostSubtractProcessor],
})
export class ProductStockPostSubtractModule {}
