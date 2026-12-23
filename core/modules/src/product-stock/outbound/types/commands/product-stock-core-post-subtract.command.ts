import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductStockCorePostSubtractAnnounceCommand {
  productIds: readonly string[];
  actorType: ActorTypeEnum;
  actorId: string;
}
