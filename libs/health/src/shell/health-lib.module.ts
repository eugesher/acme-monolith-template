import type { DynamicModule } from '@nestjs/common';

import type { AppNameEnum } from '@acme-libs/kernel';

import { HealthLibCheckLivenessCase, HealthLibCheckReadinessCase } from '../application';
import {
  HealthLibAppNameProvider,
  HealthLibDependencyProbeAdapter,
  HealthLibUptimeAdapter,
} from '../infrastructure';
import { HealthController } from './health.controller';

export class HealthLibModule {
  public static forRoot(appName: AppNameEnum): DynamicModule {
    return {
      module: HealthLibModule,
      controllers: [HealthController],
      providers: [
        HealthLibCheckLivenessCase,
        HealthLibCheckReadinessCase,
        HealthLibDependencyProbeAdapter.PROVIDER,
        HealthLibAppNameProvider.provide(appName),
        HealthLibUptimeAdapter.PROVIDER,
      ],
    };
  }
}
