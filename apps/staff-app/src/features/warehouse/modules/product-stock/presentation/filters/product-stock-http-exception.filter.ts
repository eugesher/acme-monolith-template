import { Catch, HttpStatus } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';
import {
  IdempotencyCoreBaseException,
  IdempotencyCoreExceptionCodeEnum,
} from '@acme-core/contracts/idempotency';
import {
  ProductStockCoreBaseException,
  ProductStockCoreExceptionCodeEnum,
} from '@acme-core/contracts/product-stock';

type ProductStockHttpException = IdempotencyCoreBaseException | ProductStockCoreBaseException;

@Catch(IdempotencyCoreBaseException, ProductStockCoreBaseException)
export class ProductStockHttpExceptionFilter extends DomainHttpExceptionFilter<ProductStockHttpException> {
  public static readonly STATUS: Record<ProductStockHttpException['code'], HttpStatus> = {
    [ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_QUANTITY_INVALID]: HttpStatus.BAD_REQUEST,
    [ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_PRODUCT_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_IN_FLIGHT]: HttpStatus.CONFLICT,
    [ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_INSUFFICIENT]: HttpStatus.CONFLICT,
    [IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_REUSED]: HttpStatus.UNPROCESSABLE_ENTITY,
  };

  protected readonly status = ProductStockHttpExceptionFilter.STATUS;
}
