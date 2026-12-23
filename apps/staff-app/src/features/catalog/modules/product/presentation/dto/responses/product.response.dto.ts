import { ApiProperty } from '@nestjs/swagger';

import { ProductStatusEnum } from '@acme-core/domain/product';

export class ProductResponseDto {
  @ApiProperty({ readOnly: true, example: '12' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'SKU-0001', maxLength: 64 })
  public sku: string;

  @ApiProperty({ readOnly: true, example: 'Reference product', maxLength: 255 })
  public name: string;

  @ApiProperty({ readOnly: true, enum: ProductStatusEnum, example: ProductStatusEnum.ACTIVE })
  public status: ProductStatusEnum;

  @ApiProperty({ readOnly: true, type: 'integer', example: 1 })
  public version: number;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public updatedAt: string;
}
