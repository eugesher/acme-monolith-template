import type { OrderIdempotencyOutcomeEnum } from '../enums/order-idempotency-outcome.enum';

export interface IOrderIdempotencyClaimedView {
  outcome: OrderIdempotencyOutcomeEnum.CLAIMED;
  claimId: string;
}

export interface IOrderIdempotencyInFlightView {
  outcome: OrderIdempotencyOutcomeEnum.IN_FLIGHT;
}

export interface IOrderIdempotencyMismatchView {
  outcome: OrderIdempotencyOutcomeEnum.MISMATCH;
}

export interface IOrderIdempotencyReplayView<T> {
  outcome: OrderIdempotencyOutcomeEnum.REPLAY;
  storedResponse: T;
}
