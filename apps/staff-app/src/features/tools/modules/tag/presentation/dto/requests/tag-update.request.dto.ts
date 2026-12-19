import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, Trim } from '@acme-libs/http';

export class TagUpdateRequestDto {
  @ApiPropertyOptional({
    example: 'handle-with-care',
    description: 'Trimmed; when left out, the name stays',
    minLength: 1,
    maxLength: 64,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  public name?: string;
}
