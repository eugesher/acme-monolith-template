import { ApiProperty } from '@nestjs/swagger';

export class VersionDetailsResponseDto {
  @ApiProperty({
    readOnly: true,
    type: 'integer',
    example: 4,
    description: 'The version to send in If-Match next time',
  })
  public currentVersion: number;
}
