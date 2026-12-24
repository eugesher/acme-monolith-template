import type { Nullable } from '@acme-libs/toolkit';
import type { ActorTypeEnum } from '@acme-core/domain/actor';

import type { IProductCoreWriteCommand } from './product-core-write.command';

export interface IProductCoreArchiveWriteCommand extends IProductCoreWriteCommand {
  actorType: ActorTypeEnum;
  actorId: Nullable<string>;
}
