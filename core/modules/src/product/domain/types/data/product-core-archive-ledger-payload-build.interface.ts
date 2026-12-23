import type { Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreArchiveLedgerPayloadBuild {
  previousStatus: ProductStatusEnum;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}
