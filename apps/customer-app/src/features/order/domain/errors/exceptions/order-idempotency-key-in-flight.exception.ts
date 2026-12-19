import { OrderExceptionCodeEnum } from '../codes/order-exception-code.enum';
import { OrderBaseException } from './base/order-base.exception';

export class OrderIdempotencyKeyInFlightException extends OrderBaseException {
  public readonly code = OrderExceptionCodeEnum.ORDER_IDEMPOTENCY_KEY_IN_FLIGHT;

  constructor(
    idempotencyKey: string,
    message = `Idempotency-Key ${idempotencyKey} is still being processed, retry shortly`,
  ) {
    super(message);
  }
}
