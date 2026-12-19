import { ProductExceptionCodeEnum } from '../codes/product-exception-code.enum';
import { ProductBaseException } from './base/product-base.exception';

export class ProductSkuInvalidException extends ProductBaseException {
  public readonly code = ProductExceptionCodeEnum.PRODUCT_SKU_INVALID;

  constructor(
    message = 'Product.sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
  ) {
    super(message);
  }
}
