import type { PortToken } from '@acme-libs/toolkit';

import type { ICacheTracerSpanCommand } from '../types';

export interface ICacheTracerPort {
  span<T>(command: ICacheTracerSpanCommand<T>): Promise<T>;
}

export const CACHE_TRACER_PORT: PortToken<ICacheTracerPort> = Symbol('CACHE_TRACER_PORT');
