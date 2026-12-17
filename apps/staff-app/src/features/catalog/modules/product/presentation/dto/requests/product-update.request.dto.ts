import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField } from '@acme-libs/http';

export class ProductUpdateRequestDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 255, example: 'Renamed product' })
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  public name?: string;
}
