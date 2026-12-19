import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CatalogGetProductsCase } from '../application';
import { CatalogGetProductsQueryDto, CatalogProductPageResponseDto } from '../presentation';

@ApiTags('Catalog/Product')
@Controller('catalog/products')
export class CatalogController {
  constructor(private readonly getProductsCase: CatalogGetProductsCase) {}

  @Get()
  @ApiOperation({ summary: 'List the active products, newest first' })
  @ApiOkResponse({ type: CatalogProductPageResponseDto })
  public async getProducts(
    @Query() query: CatalogGetProductsQueryDto,
  ): Promise<CatalogProductPageResponseDto> {
    const { page, limit } = query;

    return await this.getProductsCase.execute({ page, limit });
  }
}
