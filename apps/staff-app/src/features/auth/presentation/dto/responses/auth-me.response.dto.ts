import { ApiProperty } from '@nestjs/swagger';

import { RoleShortResponseDto } from './role-short.response.dto';

export class AuthMeResponseDto {
  @ApiProperty({ readOnly: true, example: '1' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'admin@example.com', maxLength: 255 })
  public email: string;

  @ApiProperty({ readOnly: true, type: [RoleShortResponseDto], description: 'Sorted by id' })
  public roles: readonly RoleShortResponseDto[];
}
