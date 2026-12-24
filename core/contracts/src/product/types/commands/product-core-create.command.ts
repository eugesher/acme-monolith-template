import type { ActorTypeEnum } from '@acme-core/domain/actor';

export interface IProductCoreCreateCommand {
  sku: string;
  name: string;
  actorType: ActorTypeEnum;
  actorId: string;
}
