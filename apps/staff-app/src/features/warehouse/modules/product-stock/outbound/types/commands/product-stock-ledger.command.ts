export interface IProductStockLedgerAppendAddedCommand {
  productStockId: string;
  subjectId: string;
  actorId: string;
  occurredAt: string;
  payload: {
    sku: string;
    quantity: number;
  };
}
