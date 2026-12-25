import { HealthLivenessStatusEnum, type AppNameEnum } from '@acme-libs/kernel';

import type { IHealthLivenessView, IHealthUptimePort } from '../../outbound';

export class HealthCheckLivenessCase {
  constructor(private readonly uptime: IHealthUptimePort) {}

  public execute(appName: AppNameEnum): IHealthLivenessView {
    const milliseconds = this.uptime.milliseconds();

    return {
      status: HealthLivenessStatusEnum.OK,
      app: appName,
      uptimeMs: Math.floor(milliseconds),
    };
  }
}
