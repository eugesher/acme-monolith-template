import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsPositive, Max } from 'class-validator';

import { PaginationHelper } from '@acme-libs/toolkit';

import { IsOptionalField } from '../validation/is-optional-field.decorator';

export class PageQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: PaginationHelper.MAX_PAGE,
    default: PaginationHelper.DEFAULT_PAGE,
    example: 1,
  })
  @IsOptionalField()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Max(PaginationHelper.MAX_PAGE)
  public page?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: PaginationHelper.MAX_LIMIT,
    default: PaginationHelper.DEFAULT_LIMIT,
    example: 20,
  })
  @IsOptionalField()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Max(PaginationHelper.MAX_LIMIT)
  public limit?: number;
}
