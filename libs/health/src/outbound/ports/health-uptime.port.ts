import type { PortToken } from '@acme-libs/toolkit';

export interface IHealthUptimePort {
  milliseconds(): number;
}

export const HEALTH_UPTIME_PORT: PortToken<IHealthUptimePort> = Symbol('HEALTH_UPTIME_PORT');
