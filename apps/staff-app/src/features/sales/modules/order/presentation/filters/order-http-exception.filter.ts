import { Catch, HttpStatus, type Type } from '@nestjs/common';

import { DomainHttpExceptionFilter } from '@acme-libs/http';

import { OrderBaseException, OrderExceptionCodeEnum } from '../../domain';
import { OrderTagNotFoundDetailsResponseDto } from '../dto';

@Catch(OrderBaseException)
export class OrderHttpExceptionFilter extends DomainHttpExceptionFilter<OrderBaseException> {
  public static readonly STATUS: Record<OrderBaseException['code'], HttpStatus> = {
    [OrderExceptionCodeEnum.ORDER_NOT_FOUND]: HttpStatus.NOT_FOUND,
    [OrderExceptionCodeEnum.ORDER_TAG_NOT_FOUND]: HttpStatus.UNPROCESSABLE_ENTITY,
  };
  public static readonly DETAILS: Partial<Record<OrderBaseException['code'], Type<unknown>>> = {
    [OrderExceptionCodeEnum.ORDER_TAG_NOT_FOUND]: OrderTagNotFoundDetailsResponseDto,
  };

  protected readonly status = OrderHttpExceptionFilter.STATUS;
}
