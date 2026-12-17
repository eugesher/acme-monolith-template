import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField } from '@acme-libs/http';

export class NoteUpdateRequestDto {
  @ApiPropertyOptional({
    example: 'Refund call',
    description: 'When left out or blank, the title stays',
    maxLength: 100,
  })
  @IsOptionalField()
  @IsString()
  @MaxLength(100)
  public title?: string;

  @ApiPropertyOptional({
    example: 'Customer called twice; refunded manually on the second call.',
    description: 'When left out, the body stays',
    minLength: 1,
    maxLength: 4000,
  })
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  public body?: string;
}
