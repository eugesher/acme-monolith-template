import type { ILedgerGetManyListQuery, ILedgerGetManyRecord } from '../types';

export interface ILedgerGetManyRepositoryPort {
  list(query: ILedgerGetManyListQuery): Promise<ILedgerGetManyRecord>;
}

export const LEDGER_GET_MANY_REPOSITORY_PORT = Symbol('LEDGER_GET_MANY_REPOSITORY_PORT');
