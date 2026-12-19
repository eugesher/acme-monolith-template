import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

import { IsOptionalField, MaxChars, Trim } from '@acme-libs/http';

export class NoteUpdateRequestDto {
  @ApiPropertyOptional({
    example: 'Refund call',
    description: 'Trimmed; when left out or blank, the title stays',
    maxLength: 100,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MaxChars(100)
  public title?: string;

  @ApiPropertyOptional({
    example: 'Customer called twice; refunded manually on the second call.',
    description: 'Trimmed; when left out, the body stays',
    minLength: 1,
    maxLength: 4000,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxChars(4000)
  public body?: string;
}
