import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { IsEntityIdList, Trim } from '@acme-libs/http';
import { EmailValue, PasswordValue } from '@acme-core/domain/account';

export class UserRegisterRequestDto {
  @ApiProperty({
    example: 'editor@example.com',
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
    minLength: PasswordValue.MIN_LENGTH,
    maxLength: PasswordValue.MAX_LENGTH,
  })
  @IsString()
  @MinLength(PasswordValue.MIN_LENGTH)
  @MaxLength(PasswordValue.MAX_LENGTH)
  public password: string;

  @IsEntityIdList({
    example: ['2'],
    description: 'The ids of the roles the staff user holds',
    maxItems: 20,
  })
  public roleIds: string[];
}
