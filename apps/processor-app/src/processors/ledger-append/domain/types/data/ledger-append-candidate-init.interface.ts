import type { Nullable } from '@acme-libs/toolkit';

export interface ILedgerAppendCandidateInit {
  operationKey: string;
  subjectType: string;
  subjectId: string;
  action: string;
  actorType: string;
  actorId: Nullable<string>;
  payload: Record<string, unknown>;
  correlationId: string;
  occurredAt: string;
}
