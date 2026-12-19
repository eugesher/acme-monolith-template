import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive, Max } from 'class-validator';

export class ProductStockAddRequestDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100_000,
    example: 10,
    description: 'Units to add',
  })
  @IsInt()
  @IsPositive()
  @Max(100_000)
  public quantity: number;
}
