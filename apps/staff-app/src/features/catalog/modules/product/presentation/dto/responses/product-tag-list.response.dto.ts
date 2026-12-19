import { ApiProperty } from '@nestjs/swagger';

import { TagShortResponseDto } from './tag-short.response.dto';

export class ProductTagListResponseDto {
  @ApiProperty({ readOnly: true, type: [TagShortResponseDto], description: 'Sorted by name' })
  public data: readonly TagShortResponseDto[];
}
