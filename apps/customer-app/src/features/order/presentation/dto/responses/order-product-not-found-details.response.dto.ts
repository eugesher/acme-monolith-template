import { ApiProperty } from '@nestjs/swagger';

export class OrderProductNotFoundDetailsResponseDto {
  @ApiProperty({
    readOnly: true,
    type: [String],
    example: ['99'],
    description:
      'The ids of the request that name no active product, once each, in the order of the request',
  })
  public missingProductIds: readonly string[];
}
