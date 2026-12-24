import { Module } from '@nestjs/common';

import { ProductCoreModule } from '@acme-core/modules/product';

import { ProductStockPostSubtractProcessor } from '../presentation';

@Module({
  imports: [ProductCoreModule],
  providers: [ProductStockPostSubtractProcessor],
})
export class ProductStockPostSubtractModule {}
