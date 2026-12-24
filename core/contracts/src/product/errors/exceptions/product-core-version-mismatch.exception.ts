import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreVersionMismatchException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH;

  constructor(
    productId: string,
    currentVersion: number,
    message = `Product ${productId}: the If-Match version does not match the current version ${currentVersion}`,
  ) {
    super(message, { currentVersion });
  }
}
