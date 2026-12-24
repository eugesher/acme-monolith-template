import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

import { IsOptionalField, MaxChars, Trim } from '@acme-libs/http';

import { NoteAggregate } from '../../../domain';

export class NoteUpdateRequestDto {
  @ApiPropertyOptional({
    example: 'Refund call',
    description: 'Trimmed; when left out or blank, the title stays',
    maxLength: NoteAggregate.TITLE_MAX_LENGTH,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MaxChars(NoteAggregate.TITLE_MAX_LENGTH)
  public title?: string;

  @ApiPropertyOptional({
    example: 'Customer called twice; refunded manually on the second call.',
    description: 'Trimmed; when left out, the body stays',
    minLength: NoteAggregate.BODY_MIN_LENGTH,
    maxLength: NoteAggregate.BODY_MAX_LENGTH,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(NoteAggregate.BODY_MIN_LENGTH)
  @MaxChars(NoteAggregate.BODY_MAX_LENGTH)
  public body?: string;
}
