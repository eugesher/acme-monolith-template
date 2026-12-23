import type { Maybe, Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductCoreArchiveCommand {
  productId: string;
  expectedVersion: Maybe<number>;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}
