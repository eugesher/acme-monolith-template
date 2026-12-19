import { ApiProperty } from '@nestjs/swagger';

export class AuthAccessTokenResponseDto {
  @ApiProperty({
    readOnly: true,
    example: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwiYXVkIjoic3RhZmYifQ.c2lnbmF0dXJl',
  })
  public accessToken: string;
}
