import { ApiResponseProperty } from '@nestjs/swagger';

import { RoleResponseDto } from './role.response.dto';

export class RoleGetManyResponseDto {
  @ApiResponseProperty({ type: [RoleResponseDto] })
  public data: RoleResponseDto[];
}
