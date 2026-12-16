import type { IPage, Nullable } from '@acme-libs/toolkit';

export type ILedgerGetManyView = IPage<{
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
}>;
