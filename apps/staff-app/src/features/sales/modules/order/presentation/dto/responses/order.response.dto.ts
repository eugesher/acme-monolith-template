import { ApiProperty } from '@nestjs/swagger';

import { ProductShortResponseDto } from './product-short.response.dto';

class OrderProductResponseDto {
  @ApiProperty({ readOnly: true, example: '900' })
  public id: string;

  @ApiProperty({ readOnly: true, type: ProductShortResponseDto })
  public product: ProductShortResponseDto;
}

export class OrderResponseDto {
  @ApiProperty({ readOnly: true, example: '600' })
  public id: string;

  @ApiProperty({ readOnly: true, example: '101' })
  public customerId: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;

  @ApiProperty({
    readOnly: true,
    type: [OrderProductResponseDto],
    description: 'One row per ordered unit, sorted by id',
  })
  public orderProducts: readonly OrderProductResponseDto[];
}
