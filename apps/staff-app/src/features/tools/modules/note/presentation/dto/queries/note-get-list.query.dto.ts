import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsBoolean, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, PageQueryDto, RequiresField } from '@acme-libs/http';

import { NoteAggregate } from '../../../domain';

export class NoteGetListQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    example: 'product',
    description:
      'The kind of thing the notes are about: 2 to 64 lowercase letters and dashes, starting with a letter',
    pattern: NoteAggregate.SUBJECT_TYPE_PATTERN.source,
  })
  @IsOptionalField()
  @IsString()
  @Matches(NoteAggregate.SUBJECT_TYPE_PATTERN, {
    message: 'subjectType must be 2 to 64 lowercase letters and dashes, starting with a letter',
  })
  public subjectType?: string;

  @ApiPropertyOptional({
    example: '42',
    description: 'An id within that kind, only together with subjectType',
    minLength: NoteAggregate.SUBJECT_ID_MIN_LENGTH,
    maxLength: NoteAggregate.SUBJECT_ID_MAX_LENGTH,
  })
  @IsOptionalField()
  @IsString()
  @MinLength(NoteAggregate.SUBJECT_ID_MIN_LENGTH)
  @MaxLength(NoteAggregate.SUBJECT_ID_MAX_LENGTH)
  @RequiresField('subjectType')
  public subjectId?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptionalField()
  @Transform((params: TransformFnParams): unknown => {
    if (params.value === 'true') {
      return true;
    }

    if (params.value === 'false') {
      return false;
    }

    return params.value;
  })
  @IsBoolean()
  public resolved?: boolean;
}
