import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseFilters,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses, ApiIdempotencyKeyHeader, IdempotencyKey } from '@acme-libs/http';
import { IdempotencyCoreExceptionCodeEnum } from '@acme-core/contracts/idempotency';
import { ProductStockCoreExceptionCodeEnum } from '@acme-core/contracts/product-stock';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import { ProductStockAddCase, ProductStockGetOneCase } from '../application';
import {
  ProductStockAddRequestDto,
  ProductStockProductIdParamDto,
  ProductStockResponseDto,
} from './dto';
import { ProductStockHttpExceptionFilter } from './filters/product-stock-http-exception.filter';

@ApiTags('Warehouse/ProductStock')
@UseFilters(ProductStockHttpExceptionFilter)
@Controller('warehouse/product-stocks')
export class ProductStockController {
  constructor(
    private readonly getOneCase: ProductStockGetOneCase,
    private readonly addCase: ProductStockAddCase,
  ) {}

  @Get(':productId')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_RESTOCK)
  @ApiOperation({ summary: 'Read the stock on hand of a product' })
  @ApiOkResponse({ type: ProductStockResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductStockHttpExceptionFilter.STATUS,
    codes: [ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_PRODUCT_NOT_FOUND],
  })
  public async getOne(
    @Param() params: ProductStockProductIdParamDto,
  ): Promise<ProductStockResponseDto> {
    const { productId } = params;

    return await this.getOneCase.execute({ productId });
  }

  @Post(':productId/add')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_RESTOCK)
  @ApiIdempotencyKeyHeader()
  @ApiOperation({ summary: 'Add units to the stock of a product (idempotent)' })
  @ApiOkResponse({ type: ProductStockResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductStockHttpExceptionFilter.STATUS,
    codes: [
      ProductStockCoreExceptionCodeEnum.PRODUCT_STOCK_PRODUCT_NOT_FOUND,
      IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_IN_FLIGHT,
      IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_REUSED,
    ],
  })
  public async add(
    @Param() params: ProductStockProductIdParamDto,
    @Body() request: ProductStockAddRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IdempotencyKey() idempotencyKey: string,
  ): Promise<ProductStockResponseDto> {
    const { productId } = params;
    const { quantity } = request;
    const { id: actorId } = user;

    return await this.addCase.execute({ productId, quantity, actorId, idempotencyKey });
  }
}
