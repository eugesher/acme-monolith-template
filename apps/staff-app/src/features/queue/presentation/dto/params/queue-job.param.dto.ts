import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength } from 'class-validator';

import { QueueNameEnum, RETRYABLE_QUEUE_NAMES } from '@acme-core/queues';

export class QueueJobParamDto {
  @ApiProperty({
    enum: RETRYABLE_QUEUE_NAMES,
    example: QueueNameEnum.LEDGER_APPEND,
    description: 'A queue whose failed jobs can be retried',
  })
  @IsIn(RETRYABLE_QUEUE_NAMES)
  public queueName: QueueNameEnum;

  @ApiProperty({ example: '42', maxLength: 128 })
  @IsString()
  @MaxLength(128)
  public jobId: string;
}
