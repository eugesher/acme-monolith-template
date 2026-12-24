import type { PortToken } from '@acme-libs/toolkit';

import type {
  IIdempotencyCorePurgeCommand,
  IIdempotencyCoreRunCommand,
  IIdempotencyCoreRunView,
} from '../types';

export interface IIdempotencyCorePort {
  run<TResponse extends object>(
    command: IIdempotencyCoreRunCommand,
    work: () => Promise<TResponse>,
  ): Promise<IIdempotencyCoreRunView<TResponse>>;
  purge(command: IIdempotencyCorePurgeCommand): Promise<void>;
}

export const IDEMPOTENCY_CORE_PORT: PortToken<IIdempotencyCorePort> =
  Symbol('IDEMPOTENCY_CORE_PORT');
