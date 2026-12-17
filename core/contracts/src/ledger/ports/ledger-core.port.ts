import type { ILedgerCoreEnqueueCommand } from '../types';

export interface ILedgerCorePort {
  enqueue(command: ILedgerCoreEnqueueCommand): Promise<void>;
}

export const LEDGER_CORE_PORT = Symbol('LEDGER_CORE_PORT');
