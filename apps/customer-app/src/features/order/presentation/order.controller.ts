import { Body, Controller, Get, Param, Post, Query, UseFilters } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '@acme-libs/auth';
import { ApiErrorResponses, ApiIdempotencyKeyHeader, IdempotencyKey } from '@acme-libs/http';
import { IdempotencyCoreExceptionCodeEnum } from '@acme-core/contracts/idempotency';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { OrderGetDetailsCase, OrderGetListCase, OrderPlaceCase } from '../application';
import { OrderExceptionCodeEnum } from '../domain';
import {
  OrderGetListQueryDto,
  OrderIdParamDto,
  OrderPlaceRequestDto,
  OrderResponseDto,
  OrderSummaryPageResponseDto,
} from './dto';
import { OrderHttpExceptionFilter } from './filters/order-http-exception.filter';

@ApiTags('Order')
@UseFilters(OrderHttpExceptionFilter)
@Controller('orders')
export class OrderController {
  constructor(
    private readonly placeCase: OrderPlaceCase,
    private readonly getListCase: OrderGetListCase,
    private readonly getDetailsCase: OrderGetDetailsCase,
  ) {}

  @Post()
  @ApiIdempotencyKeyHeader()
  @ApiOperation({ summary: 'Create an order of active products in stock (idempotent)' })
  @ApiCreatedResponse({ type: OrderResponseDto })
  @ApiErrorResponses({
    filterStatus: OrderHttpExceptionFilter.STATUS,
    filterDetails: OrderHttpExceptionFilter.DETAILS,
    codes: [
      OrderExceptionCodeEnum.ORDER_PRODUCT_NOT_FOUND,
      OrderExceptionCodeEnum.ORDER_STOCK_INSUFFICIENT,
      IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_IN_FLIGHT,
      IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_REUSED,
    ],
  })
  public async place(
    @Body() request: OrderPlaceRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<OrderResponseDto> {
    const { productIds } = request;
    const { id: customerId } = user;

    return await this.placeCase.execute({ customerId, productIds, idempotencyKey });
  }

  @Get()
  @ApiOperation({ summary: 'List the orders of the caller, newest first' })
  @ApiOkResponse({ type: OrderSummaryPageResponseDto })
  public async getList(
    @Query() query: OrderGetListQueryDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<OrderSummaryPageResponseDto> {
    const { page, limit } = query;
    const { id: customerId } = user;

    return await this.getListCase.execute({ customerId, page, limit });
  }

  @Get(':orderId')
  @ApiOperation({ summary: 'Read one order of the caller with its products' })
  @ApiOkResponse({ type: OrderResponseDto })
  @ApiErrorResponses({
    filterStatus: OrderHttpExceptionFilter.STATUS,
    filterDetails: OrderHttpExceptionFilter.DETAILS,
    codes: [OrderExceptionCodeEnum.ORDER_NOT_FOUND],
  })
  public async getDetails(
    @Param() params: OrderIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<OrderResponseDto> {
    const { orderId } = params;
    const { id: customerId } = user;

    return await this.getDetailsCase.execute({ customerId, orderId });
  }
}
