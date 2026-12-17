import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class AuthLoginRequestDto {
  @ApiProperty({ example: 'viewer@example.com', maxLength: 255 })
  @IsEmail()
  @MaxLength(255)
  public email: string;

  @ApiProperty({ example: 'change-me-please-32', minLength: 1, maxLength: 256 })
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  public password: string;
}
