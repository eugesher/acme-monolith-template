import { OrderExceptionCodeEnum } from '../codes/order-exception-code.enum';
import { OrderBaseException } from './base/order-base.exception';

export class OrderIdempotencyKeyReusedException extends OrderBaseException {
  public readonly code = OrderExceptionCodeEnum.ORDER_IDEMPOTENCY_KEY_REUSED;

  constructor(message = 'The Idempotency-Key was already used with a different request body') {
    super(message);
  }
}
