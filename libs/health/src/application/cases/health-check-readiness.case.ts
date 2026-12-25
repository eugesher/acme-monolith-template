import {
  HealthDependencyStatusEnum,
  HealthReadinessStatusEnum,
  type AppNameEnum,
} from '@acme-libs/kernel';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type {
  IHealthDependenciesView,
  IHealthDependencyProbePort,
  IHealthReadinessView,
} from '../../outbound';

export class HealthCheckReadinessCase {
  constructor(
    private readonly probes: IHealthDependencyProbePort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(appName: AppNameEnum): Promise<IHealthReadinessView> {
    const dependencies = await this.probes.probeAll();
    const names = Object.keys(dependencies) as (keyof IHealthDependenciesView)[];
    const failed = names.filter(
      (name) => dependencies[name].status !== HealthDependencyStatusEnum.OK,
    );

    if (failed.length > 0) {
      this.logger.warn({ failed }, 'Readiness check failed');

      return { status: HealthReadinessStatusEnum.NOT_READY, app: appName, dependencies };
    }

    return { status: HealthReadinessStatusEnum.READY, app: appName, dependencies };
  }
}
