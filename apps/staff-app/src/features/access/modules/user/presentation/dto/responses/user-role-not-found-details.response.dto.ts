import { ApiProperty } from '@nestjs/swagger';

export class UserRoleNotFoundDetailsResponseDto {
  @ApiProperty({
    readOnly: true,
    type: [String],
    example: ['99'],
    description: 'The ids of the request that name no role, once each, in the order of the request',
  })
  public missingRoleIds: readonly string[];
}
