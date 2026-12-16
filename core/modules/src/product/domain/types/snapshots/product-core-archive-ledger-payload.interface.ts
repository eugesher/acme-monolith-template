import type { LedgerActorTypeEnum, ProductStatusEnum } from '@acme-libs/kernel';

export interface IProductCoreArchiveLedgerPayload {
  readonly subjectId: string;
  readonly version: number;
  readonly actorType: LedgerActorTypeEnum;
  readonly actorId: string;
  readonly occurredAt: string;
  readonly payload: {
    readonly sku: string;
    readonly previousStatus: ProductStatusEnum;
  };
}
