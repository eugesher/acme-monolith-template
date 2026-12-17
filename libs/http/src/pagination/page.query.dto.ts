import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';

import { PaginationHelper } from '@acme-libs/toolkit';

import { IsOptionalField } from '../validation/decorators/is-optional-field.decorator';

export class PageQueryDto {
  @ApiPropertyOptional({ example: 1, description: `Capped at ${PaginationHelper.MAX_PAGE}` })
  @IsOptionalField()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  public page?: number;

  @ApiPropertyOptional({ example: 20, description: `Capped at ${PaginationHelper.MAX_LIMIT}` })
  @IsOptionalField()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  public limit?: number;
}
