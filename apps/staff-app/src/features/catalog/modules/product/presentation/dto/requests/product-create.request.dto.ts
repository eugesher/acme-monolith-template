import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';

export class ProductCreateRequestDto {
  @ApiProperty({
    example: 'SKU-0001',
    description: '3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
    pattern: '^[A-Z0-9][A-Z0-9-]{2,63}$',
  })
  @IsString()
  @Matches(/^[A-Z0-9][A-Z0-9-]{2,63}$/, {
    message:
      'sku must be 3 to 64 uppercase letters, digits and dashes, starting with a letter or a digit',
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
