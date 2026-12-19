import type { LedgerEntry } from '@acme-core/entities';

export type ILedgerAppendProcessInsertQuery = Pick<
  LedgerEntry,
  | 'operationKey'
  | 'subjectType'
  | 'subjectId'
  | 'action'
  | 'actorType'
  | 'actorId'
  | 'payload'
  | 'correlationId'
  | 'occurredAt'
>;
