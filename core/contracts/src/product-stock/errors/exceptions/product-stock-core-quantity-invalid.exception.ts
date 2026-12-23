import { ProductStockCoreExceptionCodeEnum } from '../codes/product-stock-core-exception-code.enum';
import { ProductStockCoreBaseException } from './base/product-stock-core-base.exception';

export class ProductStockCoreQuantityInvalidException extends ProductStockCoreBaseException {
  public readonly code = ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_QUANTITY_INVALID;

  constructor(
    maxQuantity: number,
    quantity: number,
    message = `Product restock quantity must be an integer from 1 to ${maxQuantity}, got ${quantity}`,
  ) {
    super(message);
  }
}
