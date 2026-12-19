import { ApiProperty } from '@nestjs/swagger';

import { TagShortResponseDto } from './tag-short.response.dto';

export class OrderTagListResponseDto {
  @ApiProperty({ readOnly: true, type: [TagShortResponseDto], description: 'Sorted by name' })
  public data: readonly TagShortResponseDto[];
}
