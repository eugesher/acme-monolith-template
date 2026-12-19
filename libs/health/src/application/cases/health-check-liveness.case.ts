import { Inject, Injectable } from '@nestjs/common';

import { HealthLivenessStatusEnum, type AppNameEnum } from '@acme-libs/kernel';

import {
  HEALTH_APP_NAME_TOKEN,
  HEALTH_UPTIME_PORT,
  type IHealthLivenessView,
  type IHealthUptimePort,
} from '../../outbound';

@Injectable()
export class HealthCheckLivenessCase {
  constructor(
    @Inject(HEALTH_APP_NAME_TOKEN)
    private readonly appName: AppNameEnum,
    @Inject(HEALTH_UPTIME_PORT)
    private readonly uptime: IHealthUptimePort,
  ) {}

  public execute(): IHealthLivenessView {
    const milliseconds = this.uptime.milliseconds();

    return {
      status: HealthLivenessStatusEnum.OK,
      app: this.appName,
      uptimeMs: Math.floor(milliseconds),
    };
  }
}
