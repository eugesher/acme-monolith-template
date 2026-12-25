import type { DynamicModule } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import type { AppNameEnum } from '@acme-libs/kernel';

import { HealthCheckLivenessCase, HealthCheckReadinessCase } from '../application';
import { HealthDependencyProbeAdapter, HealthUptimeAdapter } from '../infrastructure';
import { HEALTH_DEPENDENCY_PROBE_PORT, HEALTH_UPTIME_PORT } from '../outbound';
import { HealthAppNameProvider, HealthController } from '../presentation';

export class HealthModule {
  public static forRoot(appName: AppNameEnum): DynamicModule {
    return {
      module: HealthModule,
      controllers: [HealthController],
      providers: [
        ApplicationProviderHelper.create(HealthCheckLivenessCase, [HEALTH_UPTIME_PORT]),
        ApplicationProviderHelper.create(HealthCheckReadinessCase, [
          HEALTH_DEPENDENCY_PROBE_PORT,
          LOGGER_PORT,
        ]),
        HealthDependencyProbeAdapter.PROVIDER,
        HealthUptimeAdapter.PROVIDER,
        HealthAppNameProvider.provide(appName),
      ],
    };
  }
}
