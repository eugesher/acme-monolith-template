import type { ILedgerCoreAppendEnqueueCommand } from '../types';

export interface ILedgerCoreAppendPort {
  enqueue(command: ILedgerCoreAppendEnqueueCommand): Promise<void>;
}

export const LEDGER_CORE_APPEND_PORT = Symbol('LEDGER_CORE_APPEND_PORT');
