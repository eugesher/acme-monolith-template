import { ApiProperty } from '@nestjs/swagger';

import { QueueNameEnum, RETRYABLE_QUEUE_NAMES } from '@acme-core/queues';

class QueueJobCountsResponseDto {
  @ApiProperty({ readOnly: true, type: 'integer', example: 0 })
  public active: number;

  @ApiProperty({ readOnly: true, type: 'integer', example: 0 })
  public completed: number;

  @ApiProperty({ readOnly: true, type: 'integer', example: 2 })
  public failed: number;

  @ApiProperty({ readOnly: true, type: 'integer', example: 0 })
  public delayed: number;

  @ApiProperty({ readOnly: true, type: 'integer', example: 5 })
  public waiting: number;
}

export class QueueResponseDto {
  @ApiProperty({
    readOnly: true,
    enum: RETRYABLE_QUEUE_NAMES,
    example: QueueNameEnum.LEDGER_APPEND,
  })
  public name: string;

  @ApiProperty({ readOnly: true, example: false })
  public paused: boolean;

  @ApiProperty({ readOnly: true, type: QueueJobCountsResponseDto })
  public jobCounts: QueueJobCountsResponseDto;
}
