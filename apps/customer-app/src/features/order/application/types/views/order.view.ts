import type { IOrderProductView } from './order-product.view';

export interface IOrderView {
  id: string;
  createdAt: string;
  orderProducts: readonly IOrderProductView[];
}
