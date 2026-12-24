import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseFilters,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser, RequiresPermission } from '@acme-libs/auth';
import { ApiErrorResponses, ApiIfMatchHeader, IfMatch } from '@acme-libs/http';
import { ProductCoreExceptionCodeEnum } from '@acme-core/contracts/product';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';
import type { Maybe } from '@acme-libs/toolkit';
import type { IAuthCurrentUserView } from '@acme-libs/contracts/auth';

import {
  ProductArchiveCase,
  ProductCreateCase,
  ProductGetManyCase,
  ProductGetOneCase,
  ProductGetTagsCase,
  ProductPublishCase,
  ProductReplaceTagsCase,
  ProductUpdateCase,
} from '../application';
import { ProductExceptionCodeEnum } from '../domain';
import {
  ProductCreateRequestDto,
  ProductGetManyQueryDto,
  ProductIdParamDto,
  ProductPageResponseDto,
  ProductReplaceTagsRequestDto,
  ProductResponseDto,
  ProductTagListResponseDto,
  ProductUpdateRequestDto,
} from './dto';
import { ProductHttpExceptionFilter } from './filters/product-http-exception.filter';

@ApiTags('Catalog/Product')
@UseFilters(ProductHttpExceptionFilter)
@Controller('catalog/products')
export class ProductController {
  constructor(
    private readonly createCase: ProductCreateCase,
    private readonly getManyCase: ProductGetManyCase,
    private readonly getOneCase: ProductGetOneCase,
    private readonly updateCase: ProductUpdateCase,
    private readonly publishCase: ProductPublishCase,
    private readonly archiveCase: ProductArchiveCase,
    private readonly getTagsCase: ProductGetTagsCase,
    private readonly replaceTagsCase: ProductReplaceTagsCase,
  ) {}

  @Post()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_WRITE)
  @ApiOperation({ summary: 'Create a product' })
  @ApiCreatedResponse({ type: ProductResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [ProductCoreExceptionCodeEnum.PRODUCT_SKU_TAKEN],
  })
  public async create(
    @Body() request: ProductCreateRequestDto,
    @CurrentUser() user: IAuthCurrentUserView,
  ): Promise<ProductResponseDto> {
    const { sku, name } = request;
    const { id: actorId } = user;

    return await this.createCase.execute({ sku, name, actorId });
  }

  @Get()
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_READ)
  @ApiOperation({ summary: 'List the catalog products, newest first, optionally by tag' })
  @ApiOkResponse({ type: ProductPageResponseDto })
  public async getMany(@Query() query: ProductGetManyQueryDto): Promise<ProductPageResponseDto> {
    const { page, limit, tagId } = query;

    return await this.getManyCase.execute({ page, limit, tagId });
  }

  @Get(':productId')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_READ)
  @ApiOperation({ summary: 'Read one catalog product' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND],
  })
  public async getOne(@Param() params: ProductIdParamDto): Promise<ProductResponseDto> {
    const { productId } = params;

    return await this.getOneCase.execute({ productId });
  }

  @Patch(':productId')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_WRITE)
  @ApiIfMatchHeader()
  @ApiOperation({ summary: 'Update the fields of a product (optimistic concurrency)' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [
      ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND,
      ProductCoreExceptionCodeEnum.PRODUCT_VERSION_CONFLICT,
      ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH,
    ],
  })
  public async update(
    @Param() params: ProductIdParamDto,
    @Body() request: ProductUpdateRequestDto,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<ProductResponseDto> {
    const { productId } = params;
    const { name } = request;

    return await this.updateCase.execute({ productId, name, expectedVersion });
  }

  @Post(':productId/publish')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_WRITE)
  @ApiIfMatchHeader()
  @ApiOperation({
    summary: 'Publish a draft or archived product to the customer catalog (optimistic concurrency)',
  })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [
      ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND,
      ProductCoreExceptionCodeEnum.PRODUCT_OUT_OF_STOCK,
      ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH,
    ],
  })
  public async publish(
    @Param() params: ProductIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<ProductResponseDto> {
    const { productId } = params;
    const { id: actorId } = user;

    return await this.publishCase.execute({ productId, expectedVersion, actorId });
  }

  @Post(':productId/archive')
  @HttpCode(HttpStatus.OK)
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_ARCHIVE)
  @ApiIfMatchHeader()
  @ApiOperation({ summary: 'Archive a product (optimistic concurrency)' })
  @ApiOkResponse({ type: ProductResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [
      ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND,
      ProductCoreExceptionCodeEnum.PRODUCT_VERSION_MISMATCH,
    ],
  })
  public async archive(
    @Param() params: ProductIdParamDto,
    @CurrentUser() user: IAuthCurrentUserView,
    @IfMatch() expectedVersion: Maybe<number>,
  ): Promise<ProductResponseDto> {
    const { productId } = params;
    const { id: actorId } = user;

    return await this.archiveCase.execute({ productId, expectedVersion, actorId });
  }

  @Get(':productId/tags')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_READ)
  @ApiOperation({ summary: 'List the tags of a product, by name' })
  @ApiOkResponse({ type: ProductTagListResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND],
  })
  public async getTags(@Param() params: ProductIdParamDto): Promise<ProductTagListResponseDto> {
    const { productId } = params;

    return await this.getTagsCase.execute({ productId });
  }

  @Put(':productId/tags')
  @RequiresPermission<PermissionCodeEnum>(PermissionCodeEnum.PRODUCT_WRITE)
  @ApiOperation({ summary: 'Replace the tags of a product' })
  @ApiOkResponse({ type: ProductTagListResponseDto })
  @ApiErrorResponses({
    filterStatus: ProductHttpExceptionFilter.STATUS,
    filterDetails: ProductHttpExceptionFilter.DETAILS,
    codes: [
      ProductCoreExceptionCodeEnum.PRODUCT_NOT_FOUND,
      ProductExceptionCodeEnum.PRODUCT_TAG_NOT_FOUND,
    ],
  })
  public async replaceTags(
    @Param() params: ProductIdParamDto,
    @Body() request: ProductReplaceTagsRequestDto,
  ): Promise<ProductTagListResponseDto> {
    const { productId } = params;
    const { tagIds } = request;

    return await this.replaceTagsCase.execute({ productId, tagIds });
  }
}
