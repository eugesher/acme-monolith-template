import type { LedgerActorTypeEnum, ProductStatusEnum } from '@acme-libs/kernel';
import type { Nullable } from '@acme-libs/toolkit';

export interface IProductCoreLedgerAppendArchivedCommand {
  subjectId: string;
  version: number;
  actorType: LedgerActorTypeEnum;
  actorId: Nullable<string>;
  occurredAt: string;
  payload: {
    sku: string;
    previousStatus: ProductStatusEnum;
  };
}
