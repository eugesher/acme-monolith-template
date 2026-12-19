import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { IsEntityIdList, Trim } from '@acme-libs/http';

export class UserRegisterRequestDto {
  @ApiProperty({
    example: 'editor@example.com',
    format: 'email',
    maxLength: 255,
    description: 'Trimmed',
  })
  @Trim()
  @IsEmail()
  @MaxLength(255)
  public email: string;

  @ApiProperty({ example: 'change-me-please-32', minLength: 12, maxLength: 256 })
  @IsString()
  @MinLength(12)
  @MaxLength(256)
  public password: string;

  @IsEntityIdList({
    example: ['2'],
    description: 'The ids of the roles the staff user holds',
    maxItems: 20,
  })
  public roleIds: string[];
}
