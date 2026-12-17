import { ProductExceptionCodeEnum } from '../codes/product-exception-code.enum';
import { ProductBaseException } from './base/product-base.exception';

export class ProductOutOfStockException extends ProductBaseException {
  public readonly code = ProductExceptionCodeEnum.PRODUCT_OUT_OF_STOCK;

  constructor(
    productId: string,
    message = `Product ${productId} has no stock, restock it before publishing`,
  ) {
    super(message);
  }
}
