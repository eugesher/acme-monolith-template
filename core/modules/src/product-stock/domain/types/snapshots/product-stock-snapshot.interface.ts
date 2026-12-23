export interface IProductStockSnapshot {
  readonly productId: string;
  readonly sku: string;
  readonly onHand: number;
}
