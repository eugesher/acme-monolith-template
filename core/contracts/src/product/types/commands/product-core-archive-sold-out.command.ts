import type { Maybe, Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductCoreArchiveSoldOutCommand {
  productIds: Maybe<readonly string[]>;
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}
