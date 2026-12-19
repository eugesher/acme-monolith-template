import type { Nullable } from '@acme-libs/toolkit';

export interface IProductStockCoreMoveCreate {
  sign: number;
  movements: {
    productId: string;
    quantity: number;
    orderProductId: Nullable<string>;
  }[];
}
