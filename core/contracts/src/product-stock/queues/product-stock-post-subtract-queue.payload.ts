import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductStockPostSubtractQueuePayload {
  productIds: string[];
  actorType: ActorTypeEnum;
  actorId: string;
  correlationId: string;
}
