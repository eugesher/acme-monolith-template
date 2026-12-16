import type { LedgerActorTypeEnum, ProductStatusEnum } from '@acme-libs/kernel';
import type { Nullable } from '@acme-libs/toolkit';

export interface IProductCoreArchiveLedgerPayload {
  readonly subjectId: string;
  readonly version: number;
  readonly actorType: LedgerActorTypeEnum;
  readonly actorId: Nullable<string>;
  readonly occurredAt: string;
  readonly payload: {
    readonly sku: string;
    readonly previousStatus: ProductStatusEnum;
  };
}
