import type { Nullable } from '@acme-libs/toolkit';

export interface ILedgerGetManySnapshot {
  readonly id: string;
  readonly operationKey: string;
  readonly subjectType: string;
  readonly subjectId: string;
  readonly action: string;
  readonly actorType: Nullable<string>;
  readonly actorId: Nullable<string>;
  readonly payload: Record<string, unknown>;
  readonly correlationId: string;
  readonly occurredAt: string;
  readonly recordedAt: string;
}
