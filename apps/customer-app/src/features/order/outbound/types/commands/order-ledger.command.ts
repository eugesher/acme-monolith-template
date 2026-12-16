export interface IOrderLedgerAppendPlacedCommand {
  subjectId: string;
  actorId: string;
  occurredAt: string;
  payload: {
    customerId: string;
    orderProducts: {
      id: string;
      product: {
        id: string;
      };
    }[];
  };
}
