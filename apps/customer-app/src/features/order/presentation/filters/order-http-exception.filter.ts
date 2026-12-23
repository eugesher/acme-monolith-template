import { Catch, HttpStatus, type Type } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';
import {
  IdempotencyCoreBaseException,
  IdempotencyCoreExceptionCodeEnum,
} from '@acme-core/contracts/idempotency';

import { OrderBaseException, OrderExceptionCodeEnum } from '../../domain';
import {
  OrderProductNotFoundDetailsResponseDto,
  OrderStockInsufficientDetailsResponseDto,
} from '../dto';

type OrderHttpException = IdempotencyCoreBaseException | OrderBaseException;

@Catch(IdempotencyCoreBaseException, OrderBaseException)
export class OrderHttpExceptionFilter extends DomainHttpExceptionFilter<OrderHttpException> {
  public static readonly STATUS: Record<OrderHttpException['code'], HttpStatus> = {
    [OrderExceptionCodeEnum.ORDER_EMPTY]: HttpStatus.BAD_REQUEST,
    [OrderExceptionCodeEnum.ORDER_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_IN_FLIGHT]: HttpStatus.CONFLICT,
    [OrderExceptionCodeEnum.ORDER_STOCK_INSUFFICIENT]: HttpStatus.CONFLICT,
    [IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_REUSED]: HttpStatus.UNPROCESSABLE_ENTITY,
    [OrderExceptionCodeEnum.ORDER_PRODUCT_NOT_FOUND]: HttpStatus.UNPROCESSABLE_ENTITY,
  };
  public static readonly DETAILS: Partial<Record<OrderHttpException['code'], Type<unknown>>> = {
    [OrderExceptionCodeEnum.ORDER_PRODUCT_NOT_FOUND]: OrderProductNotFoundDetailsResponseDto,
    [OrderExceptionCodeEnum.ORDER_STOCK_INSUFFICIENT]: OrderStockInsufficientDetailsResponseDto,
  };

  protected readonly status = OrderHttpExceptionFilter.STATUS;
}
