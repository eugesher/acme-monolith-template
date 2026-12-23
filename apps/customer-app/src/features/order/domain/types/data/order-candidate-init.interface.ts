export interface IOrderCandidateInit {
  customerId: string;
  productIds: readonly string[];
  onSaleProductIds: readonly string[];
}
