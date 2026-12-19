import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';

export class ProductCreateRequestDto {
  @ApiProperty({
    example: 'SKU-0001',
    description: 'Uppercase letters, digits and dashes, 3-64 chars',
  })
  @IsString()
  @Matches(/^[A-Z0-9][A-Z0-9-]{2,63}$/, {
    message: 'sku must be uppercase alphanumeric with dashes, 3-64 chars',
  })
  public sku: string;

  @ApiProperty({
    minLength: 1,
    maxLength: 255,
    example: 'Reference product',
    description: 'Trimmed',
  })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  public name: string;
}
