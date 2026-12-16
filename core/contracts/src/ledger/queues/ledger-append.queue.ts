import type { Nullable } from '@acme-libs/toolkit';

export interface ILedgerAppendProcessorPayload {
  operationKey: string;
  subjectType: string;
  subjectId: string;
  action: string;
  actorType: string;
  actorId: Nullable<string>;
  payload: Record<string, unknown>;
  occurredAt: string;
  correlationId: string;
}
