import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductStockCoreAddCommand {
  productId: string;
  quantity: number;
  actorType: ActorTypeEnum;
  actorId: string;
}
