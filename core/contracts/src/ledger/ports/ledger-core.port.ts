import type { PortToken } from '@acme-libs/toolkit';

import type { ILedgerCoreEnqueueCommand } from '../types';

export interface ILedgerCorePort {
  enqueue(command: ILedgerCoreEnqueueCommand): Promise<void>;
}

export const LEDGER_CORE_PORT: PortToken<ILedgerCorePort> = Symbol('LEDGER_CORE_PORT');
