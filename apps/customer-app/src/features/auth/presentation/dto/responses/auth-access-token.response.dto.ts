import { ApiProperty } from '@nestjs/swagger';

export class AuthAccessTokenResponseDto {
  @ApiProperty({
    readOnly: true,
    example: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMCIsImF1ZCI6ImN1c3RvbWVyIn0.c2lnbmF0dXJl',
  })
  public accessToken: string;
}
