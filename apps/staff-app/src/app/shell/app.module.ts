import { Module } from '@nestjs/common';

import { HealthLibModule } from '@acme-libs/health';
import { AppNameEnum } from '@acme-libs/kernel';
import {
  AccessModule,
  AuthModule,
  CatalogModule,
  LedgerModule,
  QueueModule,
  SalesModule,
  ToolsModule,
  WarehouseModule,
} from '@acme-staff/features';
import { AuthGlobalModule } from '@acme-staff/global';

import { AppSetupModule } from '../setup/app-setup.module';

@Module({
  imports: [
    AppSetupModule.forRoot(),
    AuthGlobalModule,
    AccessModule,
    AuthModule,
    CatalogModule,
    HealthLibModule.forRoot(AppNameEnum.STAFF_APP),
    LedgerModule,
    QueueModule,
    SalesModule,
    ToolsModule,
    WarehouseModule,
  ],
})
export class AppModule {}
