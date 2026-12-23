import type { Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreArchiveLedgerPayload {
  readonly subjectId: string;
  readonly version: number;
  readonly actorType: ActorTypeEnum;
  readonly actorId: Nullable<string>;
  readonly occurredAt: string;
  readonly payload: {
    readonly sku: string;
    readonly previousStatus: ProductStatusEnum;
  };
}
