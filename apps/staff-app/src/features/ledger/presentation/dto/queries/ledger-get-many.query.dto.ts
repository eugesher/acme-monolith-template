import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, PageQueryDto, RequiresField } from '@acme-libs/http';
import { LedgerSubjectTypeEnum } from '@acme-core/domain/ledger';

export class LedgerGetManyQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: LedgerSubjectTypeEnum,
    example: LedgerSubjectTypeEnum.PRODUCT,
    description: 'The kind of thing the entries are about',
  })
  @IsOptionalField()
  @IsEnum(LedgerSubjectTypeEnum)
  public subjectType?: LedgerSubjectTypeEnum;

  @ApiPropertyOptional({
    example: '12',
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

  @ApiPropertyOptional({
    format: 'uuid',
    example: '0b8f4f9e-4c1d-4a8e-9a57-3f1e2d6c7b90',
    description: 'The correlation id of the request that caused the entry',
  })
  @IsOptionalField()
  @IsUUID()
  public correlationId?: string;
}
