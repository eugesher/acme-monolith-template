import { ApiProperty } from '@nestjs/swagger';

import { RoleShortResponseDto } from './role-short.response.dto';

export class UserRoleListResponseDto {
  @ApiProperty({ readOnly: true, type: [RoleShortResponseDto], description: 'Sorted by id' })
  public data: readonly RoleShortResponseDto[];
}
