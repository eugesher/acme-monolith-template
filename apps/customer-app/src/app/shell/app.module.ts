import { Module } from '@nestjs/common';

import { HealthLibModule } from '@acme-libs/health';
import { AppNameEnum } from '@acme-libs/kernel';
import { AuthModule, CatalogModule, OrderModule } from '@acme-customer/features';
import { AuthGlobalModule } from '@acme-customer/global';

import { AppSetupModule } from '../setup/app-setup.module';

@Module({
  imports: [
    AppSetupModule.forRoot(),
    AuthGlobalModule,
    AuthModule,
    CatalogModule,
    HealthLibModule.forRoot(AppNameEnum.CUSTOMER_APP),
    OrderModule,
  ],
})
export class AppModule {}
