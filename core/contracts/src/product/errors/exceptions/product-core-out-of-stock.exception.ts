import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreOutOfStockException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_OUT_OF_STOCK;

  constructor(
    productId: string,
    message = `Product ${productId} has no stock, restock it before publishing`,
  ) {
    super(message);
  }
}
