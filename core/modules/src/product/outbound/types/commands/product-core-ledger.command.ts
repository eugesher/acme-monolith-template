import type { Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ProductStatusEnum } from '@acme-core/domain/product';

import type { IProductSnapshot } from '../../../domain';

export interface IProductCoreLedgerAppendCreatedCommand {
  product: IProductSnapshot;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}

export interface IProductCoreLedgerAppendPublishedCommand {
  product: IProductSnapshot;
  previousStatus: ProductStatusEnum;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}

export interface IProductCoreLedgerAppendArchivedCommand {
  product: IProductSnapshot;
  previousStatus: ProductStatusEnum;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}
