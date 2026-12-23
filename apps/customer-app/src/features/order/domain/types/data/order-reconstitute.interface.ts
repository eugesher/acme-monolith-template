export interface IOrderReconstitute {
  id: string;
  customerId: string;
  createdAt: Date;
  lines: {
    id: string;
    productId: string;
  }[];
}
