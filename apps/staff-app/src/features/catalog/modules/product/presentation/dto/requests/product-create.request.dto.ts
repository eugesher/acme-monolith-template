import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';
import { ProductNameValue, SkuValue } from '@acme-core/domain/product';

export class ProductCreateRequestDto {
  @ApiProperty({
    example: 'SKU-0001',
    description: '3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
    pattern: SkuValue.PATTERN.source,
  })
  @IsString()
  @Matches(SkuValue.PATTERN, {
    message:
      'sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
  })
  public sku: string;

  @ApiProperty({
    minLength: ProductNameValue.MIN_LENGTH,
    maxLength: ProductNameValue.MAX_LENGTH,
    example: 'Reference product',
    description: 'Trimmed',
  })
  @Trim()
  @IsString()
  @MinLength(ProductNameValue.MIN_LENGTH)
  @MaxLength(ProductNameValue.MAX_LENGTH)
  public name: string;
}
