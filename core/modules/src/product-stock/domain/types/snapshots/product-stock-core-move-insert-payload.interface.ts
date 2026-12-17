import type { Nullable } from '@acme-libs/toolkit';

export interface IProductStockCoreMoveInsertPayload {
  readonly productId: string;
  readonly quantity: number;
  readonly orderProductId: Nullable<string>;
}
