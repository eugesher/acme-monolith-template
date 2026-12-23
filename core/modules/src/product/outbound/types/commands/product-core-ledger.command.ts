import type { Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ProductStatusEnum } from '@acme-core/domain/product';

export interface IProductCoreLedgerAppendArchivedCommand {
  subjectId: string;
  version: number;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
  occurredAt: string;
  payload: {
    sku: string;
    previousStatus: ProductStatusEnum;
  };
}
