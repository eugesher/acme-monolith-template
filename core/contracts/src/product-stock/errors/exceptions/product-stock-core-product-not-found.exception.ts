import { ProductStockCoreExceptionCodeEnum } from '../codes/product-stock-core-exception-code.enum';
import { ProductStockCoreBaseException } from './base/product-stock-core-base.exception';

export class ProductStockCoreProductNotFoundException extends ProductStockCoreBaseException {
  public readonly code = ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_PRODUCT_NOT_FOUND;

  constructor(productId: string, message = `Product ${productId} was not found`) {
    super(message);
  }
}
