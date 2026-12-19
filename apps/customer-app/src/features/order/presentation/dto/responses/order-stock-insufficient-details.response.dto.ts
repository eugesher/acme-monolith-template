import { ApiProperty } from '@nestjs/swagger';

export class OrderStockInsufficientDetailsResponseDto {
  @ApiProperty({ readOnly: true, example: '12', description: 'The first product short of stock' })
  public productId: string;

  @ApiProperty({ readOnly: true, type: 'integer', example: 3, description: 'The units ordered' })
  public requested: number;

  @ApiProperty({ readOnly: true, type: 'integer', example: 1, description: 'The units on hand' })
  public available: number;
}
