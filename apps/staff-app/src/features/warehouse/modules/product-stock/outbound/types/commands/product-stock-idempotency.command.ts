export interface IProductStockIdempotencyClaimCommand {
  actorId: string;
  key: string;
  body: object;
}

export interface IProductStockIdempotencyCompleteCommand {
  actorId: string;
  key: string;
  claimId: string;
  response: object;
}

export interface IProductStockIdempotencyReleaseCommand {
  actorId: string;
  key: string;
  claimId: string;
}
