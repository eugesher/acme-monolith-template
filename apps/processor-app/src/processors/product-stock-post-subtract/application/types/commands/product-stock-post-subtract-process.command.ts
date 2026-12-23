import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductStockPostSubtractProcessCommand {
  productIds: string[];
  actorType: ActorTypeEnum;
  actorId: string;
}
