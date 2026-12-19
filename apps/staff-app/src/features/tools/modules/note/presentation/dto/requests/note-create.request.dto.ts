import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, MaxChars, Trim } from '@acme-libs/http';

export class NoteCreateRequestDto {
  @ApiProperty({
    example: 'product',
    description:
      'The kind of thing the note is about: 2 to 64 lowercase letters and dashes, starting with a letter',
    pattern: '^[a-z][a-z-]{1,63}$',
  })
  @IsString()
  @Matches(/^[a-z][a-z-]{1,63}$/, {
    message: 'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
  })
  public subjectType: string;

  @ApiProperty({
    example: '42',
    description: 'An opaque id within that kind, never a foreign key; trimmed',
    minLength: 1,
    maxLength: 64,
  })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  public subjectId: string;

  @ApiPropertyOptional({
    example: 'Refund call',
    description: 'Trimmed; when left out or blank, the start of the body',
    maxLength: 100,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MaxChars(100)
  public title?: string;

  @ApiProperty({
    example: 'Customer called about this; refunded manually.',
    description: 'Trimmed',
    minLength: 1,
    maxLength: 4000,
  })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxChars(4000)
  public body: string;
}
