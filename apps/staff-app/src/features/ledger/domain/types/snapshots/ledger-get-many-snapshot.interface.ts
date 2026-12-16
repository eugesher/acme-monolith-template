import type { Nullable } from '@acme-libs/toolkit';

export interface ILedgerGetManySnapshot {
  id: string;
  operationKey: string;
  subjectType: string;
  subjectId: string;
  action: string;
  actorType: Nullable<string>;
  actorId: Nullable<string>;
  payload: Record<string, unknown>;
  correlationId: string;
  occurredAt: string;
  recordedAt: string;
}
