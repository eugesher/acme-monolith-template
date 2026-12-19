import { OrderExceptionCodeEnum } from '../codes/order-exception-code.enum';
import { OrderBaseException } from './base/order-base.exception';

export class OrderProductNotFoundException extends OrderBaseException {
  public readonly code = OrderExceptionCodeEnum.ORDER_PRODUCT_NOT_FOUND;

  constructor(missingProductIds: string[], message = 'Some of the products do not exist') {
    super(message, { missingProductIds });
  }
}
