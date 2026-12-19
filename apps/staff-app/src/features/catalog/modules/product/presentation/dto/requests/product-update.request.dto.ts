import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, Trim } from '@acme-libs/http';

export class ProductUpdateRequestDto {
  @ApiPropertyOptional({
    minLength: 1,
    maxLength: 255,
    example: 'Renamed product',
    description: 'Trimmed',
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  public name?: string;
}
