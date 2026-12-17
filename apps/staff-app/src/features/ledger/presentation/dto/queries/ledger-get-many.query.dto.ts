import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

import { IsOptionalField, PageQueryDto } from '@acme-libs/http';
import { LedgerSubjectTypeEnum } from '@acme-libs/kernel';

export class LedgerGetManyQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ example: LedgerSubjectTypeEnum.PRODUCT })
  @IsOptionalField()
  @IsString()
  @MaxLength(64)
  public subjectType?: string;

  @ApiPropertyOptional({ example: '12' })
  @IsOptionalField()
  @IsString()
  @MaxLength(64)
  public subjectId?: string;

  @ApiPropertyOptional({ description: 'The correlation id of the request that caused the entry' })
  @IsOptionalField()
  @IsString()
  @MaxLength(64)
  public correlationId?: string;
}
