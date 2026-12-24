import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';
import { EmailValue, PasswordValue } from '@acme-core/domain/account';

export class AuthLoginRequestDto {
  @ApiProperty({
    example: 'viewer@example.com',
    format: 'email',
    maxLength: EmailValue.MAX_LENGTH,
    description: 'Trimmed',
  })
  @Trim()
  @IsEmail()
  @MaxLength(EmailValue.MAX_LENGTH)
  public email: string;

  @ApiProperty({
    example: 'change-me-please-32',
    minLength: 1,
    maxLength: PasswordValue.MAX_LENGTH,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(PasswordValue.MAX_LENGTH)
  public password: string;
}
