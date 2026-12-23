import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductStockPostSubtractLifecycleArchiveCommand {
  productId: string;
  actorType: ActorTypeEnum;
  actorId: string;
}
