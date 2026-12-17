export interface IOrderGetOneView {
  id: string;
  customerId: string;
  createdAt: string;
  orderProducts: readonly {
    id: string;
    product: {
      id: string;
      sku: string;
      name: string;
    };
  }[];
}
