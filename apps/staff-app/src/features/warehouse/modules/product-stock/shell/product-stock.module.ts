import { Module } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { IdempotencyCoreModule } from '@acme-core/modules/idempotency';
import { ProductStockCoreModule } from '@acme-core/modules/product-stock';
import { IDEMPOTENCY_CORE_PORT } from '@acme-core/contracts/idempotency';
import { PRODUCT_STOCK_CORE_PORT } from '@acme-core/contracts/product-stock';

import { ProductStockAddCase, ProductStockGetOneCase } from '../application';
import { ProductStockReadRepository } from '../infrastructure';
import { PRODUCT_STOCK_READ_REPOSITORY_PORT } from '../outbound';
import { ProductStockController } from '../presentation';

@Module({
  imports: [IdempotencyCoreModule, ProductStockCoreModule],
  controllers: [ProductStockController],
  providers: [
    ApplicationProviderHelper.create(ProductStockAddCase, [
      IDEMPOTENCY_CORE_PORT,
      PRODUCT_STOCK_CORE_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(ProductStockGetOneCase, [PRODUCT_STOCK_READ_REPOSITORY_PORT]),
    ProductStockReadRepository.PROVIDER,
  ],
})
export class ProductStockModule {}
