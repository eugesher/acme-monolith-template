import { Module } from '@nestjs/common';

import { HealthModule } from '@acme-libs/health';
import { AppNameEnum } from '@acme-libs/kernel';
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
    HealthModule.forRoot(AppNameEnum.PROCESSOR_APP),
    IdempotencyPurgeModule,
    LedgerAppendModule,
    ProductSoldOutArchiveModule,
    ProductStockPostSubtractModule,
  ],
})
export class AppModule {}
