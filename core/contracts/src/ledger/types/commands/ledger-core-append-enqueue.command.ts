import type {
  LedgerActionEnum,
  LedgerActorTypeEnum,
  LedgerSubjectTypeEnum,
} from '@acme-libs/kernel';

import type { ILedgerAppendProcessorPayload } from '../../queues/ledger-append.queue';

export type ILedgerCoreAppendEnqueueCommand = Omit<
  ILedgerAppendProcessorPayload,
  'action' | 'actorType' | 'correlationId' | 'subjectType'
> & {
  subjectType: LedgerSubjectTypeEnum;
  action: LedgerActionEnum;
  actorType: LedgerActorTypeEnum;
};
