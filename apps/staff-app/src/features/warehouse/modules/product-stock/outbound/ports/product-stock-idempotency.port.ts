import type {
  IProductStockIdempotencyClaimCommand,
  IProductStockIdempotencyClaimedView,
  IProductStockIdempotencyCompleteCommand,
  IProductStockIdempotencyInFlightView,
  IProductStockIdempotencyMismatchView,
  IProductStockIdempotencyReleaseCommand,
  IProductStockIdempotencyReplayView,
} from '../types';

export interface IProductStockIdempotencyPort {
  claim<T>(
    command: IProductStockIdempotencyClaimCommand,
  ): Promise<
    | IProductStockIdempotencyClaimedView
    | IProductStockIdempotencyInFlightView
    | IProductStockIdempotencyMismatchView
    | IProductStockIdempotencyReplayView<T>
  >;
  complete(command: IProductStockIdempotencyCompleteCommand): Promise<void>;
  release(command: IProductStockIdempotencyReleaseCommand): Promise<void>;
}

export const PRODUCT_STOCK_IDEMPOTENCY_PORT = Symbol('PRODUCT_STOCK_IDEMPOTENCY_PORT');
