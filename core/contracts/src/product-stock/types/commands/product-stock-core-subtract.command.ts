import type { ActorTypeEnum } from '@acme-core/domain/actor';

interface IProductStockCoreSubtractLine {
  productId: string;
  orderProductId: string;
  quantity: number;
}

export interface IProductStockCoreSubtractCommand {
  lines: readonly IProductStockCoreSubtractLine[];
  actorType: ActorTypeEnum;
  actorId: string;
}
