import { Module } from '@nestjs/common';

import { HealthModule } from '@acme-processor/features';
import {
  IdempotencyPurgeModule,
  LedgerAppendModule,
  ProductSoldOutArchiveModule,
  ProductStockPostSubtractModule,
} from '@acme-processor/processors';

import { AppSetupModule } from '../setup/app-setup.module';

@Module({
  imports: [
    AppSetupModule.forRoot(),
    HealthModule,
    IdempotencyPurgeModule,
    LedgerAppendModule,
    ProductSoldOutArchiveModule,
    ProductStockPostSubtractModule,
  ],
})
export class AppModule {}
