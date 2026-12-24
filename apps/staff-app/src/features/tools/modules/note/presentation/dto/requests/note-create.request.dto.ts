import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, MaxChars, Trim } from '@acme-libs/http';

import { NoteAggregate } from '../../../domain';

export class NoteCreateRequestDto {
  @ApiProperty({
    example: 'product',
    description:
      'The kind of thing the note is about: 2 to 64 lowercase letters and dashes, starting with a letter',
    pattern: NoteAggregate.SUBJECT_TYPE_PATTERN.source,
  })
  @IsString()
  @Matches(NoteAggregate.SUBJECT_TYPE_PATTERN, {
    message: 'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
  })
  public subjectType: string;

  @ApiProperty({
    example: '42',
    description: 'An opaque id within that kind, never a foreign key; trimmed',
    minLength: NoteAggregate.SUBJECT_ID_MIN_LENGTH,
    maxLength: NoteAggregate.SUBJECT_ID_MAX_LENGTH,
  })
  @Trim()
  @IsString()
  @MinLength(NoteAggregate.SUBJECT_ID_MIN_LENGTH)
  @MaxLength(NoteAggregate.SUBJECT_ID_MAX_LENGTH)
  public subjectId: string;

  @ApiPropertyOptional({
    example: 'Refund call',
    description: 'Trimmed; when left out or blank, the start of the body',
    maxLength: NoteAggregate.TITLE_MAX_LENGTH,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MaxChars(NoteAggregate.TITLE_MAX_LENGTH)
  public title?: string;

  @ApiProperty({
    example: 'Customer called about this; refunded manually.',
    description: 'Trimmed',
    minLength: NoteAggregate.BODY_MIN_LENGTH,
    maxLength: NoteAggregate.BODY_MAX_LENGTH,
  })
  @Trim()
  @IsString()
  @MinLength(NoteAggregate.BODY_MIN_LENGTH)
  @MaxChars(NoteAggregate.BODY_MAX_LENGTH)
  public body: string;
}
