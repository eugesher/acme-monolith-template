import { ProductStockExceptionCodeEnum } from '../codes/product-stock-exception-code.enum';
import { ProductStockBaseException } from './base/product-stock-base.exception';

export class ProductStockIdempotencyKeyInFlightException extends ProductStockBaseException {
  public readonly code = ProductStockExceptionCodeEnum.PRODUCT_STOCK_IDEMPOTENCY_KEY_IN_FLIGHT;

  constructor(
    idempotencyKey: string,
    message = `Idempotency-Key ${idempotencyKey} is still being processed, retry shortly`,
  ) {
    super(message);
  }
}
