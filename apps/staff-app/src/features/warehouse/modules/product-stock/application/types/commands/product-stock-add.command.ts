export interface IProductStockAddCommand {
  productId: string;
  quantity: number;
  actorId: string;
  idempotencyKey: string;
}
