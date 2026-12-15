import type {
  IOrderIdempotencyClaimCommand,
  IOrderIdempotencyClaimedView,
  IOrderIdempotencyCompleteCommand,
  IOrderIdempotencyInFlightView,
  IOrderIdempotencyMismatchView,
  IOrderIdempotencyReleaseCommand,
  IOrderIdempotencyReplayView,
} from '../types';

export interface IOrderIdempotencyPort {
  claim<T>(
    command: IOrderIdempotencyClaimCommand,
  ): Promise<
    | IOrderIdempotencyClaimedView
    | IOrderIdempotencyInFlightView
    | IOrderIdempotencyMismatchView
    | IOrderIdempotencyReplayView<T>
  >;
  complete(command: IOrderIdempotencyCompleteCommand): Promise<void>;
  release(command: IOrderIdempotencyReleaseCommand): Promise<void>;
}

export const ORDER_IDEMPOTENCY_PORT = Symbol('ORDER_IDEMPOTENCY_PORT');
