import { ProductStockCoreExceptionCodeEnum } from '../codes/product-stock-core-exception-code.enum';
import { ProductStockCoreBaseException } from './base/product-stock-core-base.exception';

export class ProductStockCoreInsufficientException extends ProductStockCoreBaseException {
  public readonly code = ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_INSUFFICIENT;

  constructor(
    public readonly productId: string,
    public readonly requested: number,
    public readonly available: number,
    message = `Product ${productId} has ${available} in stock, ${requested} requested`,
  ) {
    super(message, { productId, requested, available });
  }
}
