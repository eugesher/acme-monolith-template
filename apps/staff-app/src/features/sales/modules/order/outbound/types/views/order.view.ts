import type { IOrderProductView } from './order-product.view';

export interface IOrderView {
  id: string;
  customerId: string;
  createdAt: string;
  orderProducts: IOrderProductView[];
}
