import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

import { IsEntityId } from '@acme-libs/http';

export class UserRegisterRequestDto {
  @ApiProperty({ example: 'editor@example.com', maxLength: 255 })
  @IsEmail()
  @MaxLength(255)
  public email: string;

  @ApiProperty({ example: 'change-me-please-32', minLength: 12, maxLength: 256 })
  @IsString()
  @MinLength(12)
  @MaxLength(256)
  public password: string;

  @IsEntityId({
    example: ['2'],
    description: 'The ids of the roles the staff user holds, up to 20',
    each: true,
  })
  @IsArray()
  @ArrayMaxSize(20)
  public roleIds: string[];
}
