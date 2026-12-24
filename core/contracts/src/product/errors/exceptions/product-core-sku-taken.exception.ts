import { ProductCoreExceptionCodeEnum } from '../codes/product-core-exception-code.enum';
import { ProductCoreBaseException } from './base/product-core-base.exception';

export class ProductCoreSkuTakenException extends ProductCoreBaseException {
  public readonly code = ProductCoreExceptionCodeEnum.PRODUCT_SKU_TAKEN;

  constructor(sku: string, message = `Product sku ${sku} is already registered`) {
    super(message);
  }
}
