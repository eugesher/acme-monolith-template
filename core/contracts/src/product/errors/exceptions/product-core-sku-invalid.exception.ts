import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreSkuInvalidException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_SKU_INVALID;

  constructor(
    message = 'Product.sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
  ) {
    super(message);
  }
}
