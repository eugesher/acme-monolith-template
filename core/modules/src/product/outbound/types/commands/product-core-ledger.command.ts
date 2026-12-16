import type { LedgerActorTypeEnum, ProductStatusEnum } from '@acme-libs/kernel';

export interface IProductCoreLedgerAppendArchivedCommand {
  subjectId: string;
  version: number;
  actorType: LedgerActorTypeEnum;
  actorId: string;
  occurredAt: string;
  payload: {
    sku: string;
    previousStatus: ProductStatusEnum;
  };
}
