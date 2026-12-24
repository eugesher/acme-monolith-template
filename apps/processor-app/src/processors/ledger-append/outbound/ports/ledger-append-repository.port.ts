import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { ILedgerEntryCandidate, LedgerEntryAggregate } from '../../domain';

export interface ILedgerAppendRepositoryPort {
  insert(candidate: ILedgerEntryCandidate): Promise<Nullable<LedgerEntryAggregate>>;
  findByOperationKey(operationKey: string): Promise<LedgerEntryAggregate>;
}

export const LEDGER_APPEND_REPOSITORY_PORT: PortToken<ILedgerAppendRepositoryPort> = Symbol(
  'LEDGER_APPEND_REPOSITORY_PORT',
);
