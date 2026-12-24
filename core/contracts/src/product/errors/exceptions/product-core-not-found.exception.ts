import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreNotFoundException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND;

  constructor(productId: string, message = `Product ${productId} was not found`) {
    super(message);
  }
}
