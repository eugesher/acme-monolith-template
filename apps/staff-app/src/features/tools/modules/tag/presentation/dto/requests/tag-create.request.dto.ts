import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';

export class TagCreateRequestDto {
  @ApiProperty({ example: 'fragile', minLength: 1, maxLength: 64, description: 'Trimmed' })
  @Trim()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  public name: string;
}
