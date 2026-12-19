export interface IProductStockInventoryAddCommand {
  productId: string;
  quantity: number;
}

export interface IProductStockInventoryLockCommand {
  productId: string;
}
