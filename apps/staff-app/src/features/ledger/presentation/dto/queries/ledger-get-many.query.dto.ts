import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

import { IsOptionalField, PageQueryDto, RequiresField } from '@acme-libs/http';
import { LedgerSubjectTypeEnum } from '@acme-libs/kernel';

export class LedgerGetManyQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    example: LedgerSubjectTypeEnum.PRODUCT,
    description: 'The kind of thing the entries are about',
    maxLength: 64,
  })
  @IsOptionalField()
  @IsString()
  @MaxLength(64)
  public subjectType?: string;

  @ApiPropertyOptional({
    example: '12',
    description: 'An id within that kind, only together with subjectType',
    maxLength: 64,
  })
  @IsOptionalField()
  @IsString()
  @MaxLength(64)
  @RequiresField('subjectType')
  public subjectId?: string;

  @ApiPropertyOptional({
    description: 'The correlation id of the request that caused the entry',
    maxLength: 64,
  })
  @IsOptionalField()
  @IsString()
  @MaxLength(64)
  public correlationId?: string;
}
