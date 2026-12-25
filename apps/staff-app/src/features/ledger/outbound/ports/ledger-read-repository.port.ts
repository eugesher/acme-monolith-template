import type { PortToken } from '@acme-libs/toolkit';

import type { ILedgerEntryView, ILedgerListQuery } from '../types';

export interface ILedgerReadRepositoryPort {
  list(query: ILedgerListQuery): Promise<[ILedgerEntryView[], number]>;
}

export const LEDGER_READ_REPOSITORY_PORT: PortToken<ILedgerReadRepositoryPort> = Symbol(
  'LEDGER_READ_REPOSITORY_PORT',
);
