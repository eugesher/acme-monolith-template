import type { LedgerActorTypeEnum, ProductStatusEnum } from '@acme-libs/kernel';
import type { Nullable } from '@acme-libs/toolkit';

export interface IProductCoreArchiveLedgerPayloadBuild {
  previousStatus: ProductStatusEnum;
  actorType: LedgerActorTypeEnum;
  actorId: Nullable<string>;
}
