import { ApiProperty } from '@nestjs/swagger';

export class ProductTagNotFoundDetailsResponseDto {
  @ApiProperty({
    readOnly: true,
    type: [String],
    example: ['99'],
    description: 'The ids of the request that name no tag, once each, in the order of the request',
  })
  public missingTagIds: readonly string[];
}
