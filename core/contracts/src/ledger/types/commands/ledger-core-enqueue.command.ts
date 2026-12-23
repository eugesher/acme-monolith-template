import type { Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';
import type { LedgerActionEnum, LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';

export interface ILedgerCoreEnqueueCommand {
  operationKey: string;
  subjectType: LedgerSubjectTypeEnum;
  subjectId: string;
  action: LedgerActionEnum;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
  payload: Record<string, unknown>;
  occurredAt: string;
}
