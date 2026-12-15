import type { ProductStockIdempotencyOutcomeEnum } from '../enums/product-stock-idempotency-outcome.enum';

export interface IProductStockIdempotencyClaimedView {
  outcome: ProductStockIdempotencyOutcomeEnum.CLAIMED;
  claimId: string;
}

export interface IProductStockIdempotencyInFlightView {
  outcome: ProductStockIdempotencyOutcomeEnum.IN_FLIGHT;
}

export interface IProductStockIdempotencyMismatchView {
  outcome: ProductStockIdempotencyOutcomeEnum.MISMATCH;
}

export interface IProductStockIdempotencyReplayView<T> {
  outcome: ProductStockIdempotencyOutcomeEnum.REPLAY;
  storedResponse: T;
}
