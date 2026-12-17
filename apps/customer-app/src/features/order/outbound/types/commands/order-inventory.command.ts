export interface IOrderInventoryLockCommand {
  productIds: readonly string[];
}

export interface IOrderInventoryWithdrawCommand {
  movements: {
    productId: string;
    orderProductId: string;
  }[];
  customerId: string;
}
