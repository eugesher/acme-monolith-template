import type { LedgerActorTypeEnum, ProductStatusEnum } from '@acme-libs/kernel';

export interface IProductCoreArchiveLedgerPayloadBuild {
  previousStatus: ProductStatusEnum;
  actorType: LedgerActorTypeEnum;
  actorId: string;
}
