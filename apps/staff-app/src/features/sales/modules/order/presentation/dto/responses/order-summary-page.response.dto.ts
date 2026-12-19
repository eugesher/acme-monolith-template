import { ApiProperty } from '@nestjs/swagger';

import { PageResponseType } from '@acme-libs/http';

class OrderSummaryResponseDto {
  @ApiProperty({ readOnly: true, example: '600' })
  public id: string;

  @ApiProperty({ readOnly: true, example: '101' })
  public customerId: string;

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;
}

export class OrderSummaryPageResponseDto extends PageResponseType(OrderSummaryResponseDto) {}
