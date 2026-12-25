import type { PortToken } from '@acme-libs/toolkit';

import type { IHealthDependenciesView } from '../types';

export interface IHealthDependencyProbePort {
  probeAll(): Promise<IHealthDependenciesView>;
}

export const HEALTH_DEPENDENCY_PROBE_PORT: PortToken<IHealthDependencyProbePort> = Symbol(
  'HEALTH_DEPENDENCY_PROBE_PORT',
);
