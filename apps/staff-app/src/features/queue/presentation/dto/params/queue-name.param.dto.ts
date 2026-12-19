import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { QueueNameEnum } from '@acme-libs/kernel';

export class QueueNameParamDto {
  @ApiProperty({
    enum: QueueNameEnum,
    example: QueueNameEnum.LEDGER_APPEND,
    description: 'A queue whose failed jobs can be retried',
  })
  @IsEnum(QueueNameEnum)
  public queueName: QueueNameEnum;
}
