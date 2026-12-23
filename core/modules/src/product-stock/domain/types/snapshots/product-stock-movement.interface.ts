import type { Nullable } from '@acme-libs/toolkit';

export interface IProductStockMovement {
  readonly quantity: number;
  readonly orderProductId: Nullable<string>;
}
