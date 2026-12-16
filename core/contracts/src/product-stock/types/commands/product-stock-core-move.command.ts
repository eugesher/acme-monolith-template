import type { LedgerActorTypeEnum } from '@acme-libs/kernel';
import type { Nullable } from '@acme-libs/toolkit';

import type { ProductStockCoreMovementKindEnum } from '../enums/product-stock-core-movement-kind.enum';

interface IProductStockCoreMoveMovement {
  productId: string;
  quantity: number;
  orderProductId: Nullable<string>;
}

export type IProductStockCoreMoveCommand =
  | {
      kind: ProductStockCoreMovementKindEnum.ADD;
      movements: IProductStockCoreMoveMovement[];
    }
  | {
      kind: ProductStockCoreMovementKindEnum.SUBTRACT;
      movements: IProductStockCoreMoveMovement[];
      actorType: LedgerActorTypeEnum;
      actorId: string;
    };
