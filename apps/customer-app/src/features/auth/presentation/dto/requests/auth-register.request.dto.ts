import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { Trim } from '@acme-libs/http';
import { EmailValue, PasswordValue } from '@acme-core/domain/account';

export class AuthRegisterRequestDto {
  @ApiProperty({
    example: 'eve@example.com',
    format: 'email',
    maxLength: EmailValue.MAX_LENGTH,
    description: 'Trimmed',
  })
  @Trim()
  @IsEmail()
  @MaxLength(EmailValue.MAX_LENGTH)
  public email: string;

  @ApiProperty({
    example: 'eve-password-please-change',
    minLength: PasswordValue.MIN_LENGTH,
    maxLength: PasswordValue.MAX_LENGTH,
  })
  @IsString()
  @MinLength(PasswordValue.MIN_LENGTH)
  @MaxLength(PasswordValue.MAX_LENGTH)
  public password: string;
}
