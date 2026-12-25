import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

import { QueueNameEnum, RETRYABLE_QUEUE_NAMES } from '@acme-core/queues';

export class QueueNameParamDto {
  @ApiProperty({
    enum: RETRYABLE_QUEUE_NAMES,
    example: QueueNameEnum.LEDGER_APPEND,
    description: 'A queue whose failed jobs can be retried',
  })
  @IsIn(RETRYABLE_QUEUE_NAMES)
  public queueName: QueueNameEnum;
}
