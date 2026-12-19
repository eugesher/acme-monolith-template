import { ApiProperty } from '@nestjs/swagger';

export class ProductShortResponseDto {
  @ApiProperty({ readOnly: true, example: '100' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'SKU-0001', maxLength: 64 })
  public sku: string;

  @ApiProperty({ readOnly: true, example: 'Reference product', maxLength: 255 })
  public name: string;
}
