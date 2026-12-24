import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';

import { TagAggregate } from '../../../domain';

export class TagCreateRequestDto {
  @ApiProperty({
    example: 'fragile',
    minLength: TagAggregate.NAME_MIN_LENGTH,
    maxLength: TagAggregate.NAME_MAX_LENGTH,
    description: 'Trimmed',
  })
  @Trim()
  @IsString()
  @MinLength(TagAggregate.NAME_MIN_LENGTH)
  @MaxLength(TagAggregate.NAME_MAX_LENGTH)
  public name: string;
}
