import type { DynamicModule } from '@nestjs/common';

import type { AppNameEnum } from '@acme-libs/kernel';

import { HealthCheckLivenessCase, HealthCheckReadinessCase } from '../application';
import {
  HealthAppNameProvider,
  HealthDependencyProbeAdapter,
  HealthUptimeAdapter,
} from '../infrastructure';
import { HealthController } from './health.controller';

export class HealthModule {
  public static forRoot(appName: AppNameEnum): DynamicModule {
    return {
      module: HealthModule,
      controllers: [HealthController],
      providers: [
        HealthCheckLivenessCase,
        HealthCheckReadinessCase,
        HealthDependencyProbeAdapter.PROVIDER,
        HealthAppNameProvider.provide(appName),
        HealthUptimeAdapter.PROVIDER,
      ],
    };
  }
}
