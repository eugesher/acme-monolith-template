import type { PortToken } from '@acme-libs/toolkit';

import type { IIdempotencyCoreRunCommand, IIdempotencyCoreRunView } from '../types';

export interface IIdempotencyCorePort {
  run<TResponse extends object>(
    command: IIdempotencyCoreRunCommand,
    work: () => Promise<TResponse>,
  ): Promise<IIdempotencyCoreRunView<TResponse>>;
}

export const IDEMPOTENCY_CORE_PORT: PortToken<IIdempotencyCorePort> =
  Symbol('IDEMPOTENCY_CORE_PORT');
