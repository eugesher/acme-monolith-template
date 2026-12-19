import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, MaxLength } from 'class-validator';

import { QueueNameEnum } from '@acme-libs/kernel';

export class QueueJobParamDto {
  @ApiProperty({
    enum: QueueNameEnum,
    example: QueueNameEnum.LEDGER_APPEND,
    description: 'A queue whose failed jobs can be retried',
  })
  @IsEnum(QueueNameEnum)
  public queueName: QueueNameEnum;

  @ApiProperty({ example: '42', maxLength: 128 })
  @IsString()
  @MaxLength(128)
  public jobId: string;
}
