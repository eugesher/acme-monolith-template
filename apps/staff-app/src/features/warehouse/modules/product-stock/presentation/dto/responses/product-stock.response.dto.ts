import { ApiProperty } from '@nestjs/swagger';

export class ProductStockResponseDto {
  @ApiProperty({ readOnly: true, example: '12' })
  public productId: string;

  @ApiProperty({
    readOnly: true,
    type: 'integer',
    example: 25,
    description: 'The sum of the movements of the product',
  })
  public onHand: number;
}
