import { ApiProperty } from '@nestjs/swagger';

import { QueueResponseDto } from './queue.response.dto';

export class QueueListResponseDto {
  @ApiProperty({ readOnly: true, type: [QueueResponseDto], description: 'Sorted by name' })
  public data: readonly QueueResponseDto[];
}
