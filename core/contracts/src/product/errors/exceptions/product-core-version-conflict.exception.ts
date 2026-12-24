import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreVersionConflictException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_VERSION_CONFLICT;

  constructor(
    productId: string,
    attempts: number,
    currentVersion: number,
    message = `Product ${productId} write lost the optimistic race after ${attempts} attempts`,
  ) {
    super(message, { currentVersion });
  }
}
