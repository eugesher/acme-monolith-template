import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreNameInvalidException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_NAME_INVALID;

  constructor(
    maxLength: number,
    message = `Product.name must be a non-empty string of at most ${maxLength} characters`,
  ) {
    super(message);
  }
}
