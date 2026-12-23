import type { ActorTypeEnum } from '@acme-core/domain/actor';

import type { IProductStockCoreMovementView } from '../views/product-stock-core-movement.view';

export interface IProductStockCoreLedgerAppendAddedCommand {
  movement: IProductStockCoreMovementView;
  productId: string;
  sku: string;
  quantity: number;
  actorType: ActorTypeEnum;
  actorId: string;
}
