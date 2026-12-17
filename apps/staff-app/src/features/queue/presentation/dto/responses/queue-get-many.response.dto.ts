import { ApiResponseProperty } from '@nestjs/swagger';

import { QueueResponseDto } from './queue.response.dto';

export class QueueGetManyResponseDto {
  @ApiResponseProperty({ type: [QueueResponseDto] })
  public data: QueueResponseDto[];
}
