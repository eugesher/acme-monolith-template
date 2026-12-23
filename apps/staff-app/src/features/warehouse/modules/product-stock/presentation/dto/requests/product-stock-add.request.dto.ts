import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive, Max } from 'class-validator';

import { RestockQuantityValue } from '@acme-core/domain/product-stock';

export class ProductStockAddRequestDto {
  @ApiProperty({
    type: 'integer',
    minimum: RestockQuantityValue.MIN,
    maximum: RestockQuantityValue.MAX,
    example: 10,
    description: 'Units to add',
  })
  @IsInt()
  @IsPositive()
  @Max(RestockQuantityValue.MAX)
  public quantity: number;
}
