import type { LedgerEntry } from '@acme-core/entities';

import type { LedgerAppendProcessInsertOutcomeEnum } from '../enums/ledger-append-process-insert-outcome.enum';

export type ILedgerAppendProcessRecord = Pick<LedgerEntry, 'id'>;

export type ILedgerAppendProcessInsertRecord =
  | (Pick<LedgerEntry, 'id'> & { outcome: LedgerAppendProcessInsertOutcomeEnum.INSERTED })
  | { outcome: LedgerAppendProcessInsertOutcomeEnum.DUPLICATE };
