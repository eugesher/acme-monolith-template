import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';

export class AuthLoginRequestDto {
  @ApiProperty({
    example: 'viewer@example.com',
    format: 'email',
    maxLength: 255,
    description: 'Trimmed',
  })
  @Trim()
  @IsEmail()
  @MaxLength(255)
  public email: string;

  @ApiProperty({ example: 'change-me-please-32', minLength: 1, maxLength: 256 })
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  public password: string;
}
