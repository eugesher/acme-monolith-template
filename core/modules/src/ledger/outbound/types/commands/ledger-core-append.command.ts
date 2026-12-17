import type {
  LedgerActionEnum,
  LedgerActorTypeEnum,
  LedgerSubjectTypeEnum,
} from '@acme-libs/kernel';
import type { Nullable } from '@acme-libs/toolkit';

export interface ILedgerCoreAppendEnqueueCommand {
  operationKey: string;
  subjectType: LedgerSubjectTypeEnum;
  subjectId: string;
  action: LedgerActionEnum;
  actorType: LedgerActorTypeEnum;
  actorId: Nullable<string>;
  payload: Record<string, unknown>;
  occurredAt: string;
  correlationId: string;
  timeoutMs: number;
}
