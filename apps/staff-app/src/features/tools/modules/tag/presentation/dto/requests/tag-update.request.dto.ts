import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { IsOptionalField, Trim } from '@acme-libs/http';

import { TagAggregate } from '../../../domain';

export class TagUpdateRequestDto {
  @ApiPropertyOptional({
    example: 'handle-with-care',
    description: 'Trimmed; when left out, the name stays',
    minLength: TagAggregate.NAME_MIN_LENGTH,
    maxLength: TagAggregate.NAME_MAX_LENGTH,
  })
  @Trim()
  @IsOptionalField()
  @IsString()
  @MinLength(TagAggregate.NAME_MIN_LENGTH)
  @MaxLength(TagAggregate.NAME_MAX_LENGTH)
  public name?: string;
}
