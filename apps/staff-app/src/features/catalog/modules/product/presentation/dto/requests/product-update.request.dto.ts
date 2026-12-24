import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, Trim } from '@acme-libs/http';
import { ProductNameValue } from '@acme-core/domain/product';

export class ProductUpdateRequestDto {
  @ApiPropertyOptional({
    minLength: ProductNameValue.MIN_LENGTH,
    maxLength: ProductNameValue.MAX_LENGTH,
    example: 'Renamed product',
    description: 'Trimmed',
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(ProductNameValue.MIN_LENGTH)
  @MaxLength(ProductNameValue.MAX_LENGTH)
  public name?: string;
}
