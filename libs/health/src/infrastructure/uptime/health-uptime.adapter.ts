import { Injectable, type ClassProvider } from '@nestjs/common';

import { HEALTH_UPTIME_PORT, type IHealthUptimePort } from '../../outbound';

@Injectable()
export class HealthUptimeAdapter implements IHealthUptimePort {
  public static readonly PROVIDER: ClassProvider<IHealthUptimePort> = {
    provide: HEALTH_UPTIME_PORT,
    useClass: HealthUptimeAdapter,
  };

  private static readonly MS_PER_SECOND = 1000;

  public milliseconds(): number {
    return process.uptime() * HealthUptimeAdapter.MS_PER_SECOND;
  }
}
