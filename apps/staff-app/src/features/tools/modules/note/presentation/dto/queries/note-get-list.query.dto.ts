import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsBoolean, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, PageQueryDto, RequiresField } from '@acme-libs/http';

export class NoteGetListQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ example: 'product', description: 'The kind of thing the notes are about' })
  @IsOptionalField()
  @IsString()
  @Matches(/^[a-z][a-z-]{1,63}$/, { message: 'subjectType must be lowercase letters and dashes' })
  public subjectType?: string;

  @ApiPropertyOptional({
    example: '42',
    description: 'An id within that kind, only together with subjectType',
    minLength: 1,
    maxLength: 64,
  })
  @IsOptionalField()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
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
