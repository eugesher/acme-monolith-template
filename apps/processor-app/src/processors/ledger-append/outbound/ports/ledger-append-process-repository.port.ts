import type {
  ILedgerAppendProcessInsertQuery,
  ILedgerAppendProcessInsertRecord,
  ILedgerAppendProcessRecord,
} from '../types';

export interface ILedgerAppendProcessRepositoryPort {
  insert(record: ILedgerAppendProcessInsertQuery): Promise<ILedgerAppendProcessInsertRecord>;
  findByOperationKey(operationKey: string): Promise<ILedgerAppendProcessRecord>;
}

export const LEDGER_APPEND_PROCESS_REPOSITORY_PORT = Symbol(
  'LEDGER_APPEND_PROCESS_REPOSITORY_PORT',
);
