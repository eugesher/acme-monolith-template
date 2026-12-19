import { ApiProperty } from '@nestjs/swagger';

import { RoleResponseDto } from './role.response.dto';

export class RoleListResponseDto {
  @ApiProperty({ readOnly: true, type: [RoleResponseDto] })
  public data: readonly RoleResponseDto[];
}
