import type { Maybe } from '@acme-libs/toolkit';

export interface ILedgerListQuery {
  limit: number;
  offset: number;
  subjectType: Maybe<string>;
  subjectId: Maybe<string>;
  correlationId: Maybe<string>;
}
