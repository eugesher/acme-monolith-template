import type { Nullable } from '@acme-libs/toolkit';

export interface ILedgerAppendEntryCandidate {
  readonly operationKey: string;
  readonly subjectType: string;
  readonly subjectId: string;
  readonly action: string;
  readonly actorType: string;
  readonly actorId: Nullable<string>;
  readonly payload: Record<string, unknown>;
  readonly correlationId: string;
  readonly occurredAt: Date;
}
