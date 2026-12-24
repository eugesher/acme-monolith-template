import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreVersionInvalidException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_VERSION_INVALID;

  constructor(
    version: number,
    message = `Product.version must be a positive integer, got ${version}`,
  ) {
    super(message);
  }
}
