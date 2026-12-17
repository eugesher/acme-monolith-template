import { ApiResponseProperty } from '@nestjs/swagger';

import { UserStatusEnum } from '@acme-libs/kernel';

export class UserResponseDto {
  @ApiResponseProperty({ example: '4' })
  public id: string;

  @ApiResponseProperty({ example: 'editor@example.com' })
  public email: string;

  @ApiResponseProperty({ enum: UserStatusEnum, example: UserStatusEnum.ACTIVE })
  public status: UserStatusEnum;

  @ApiResponseProperty({ example: ['2', '3'] })
  public roleIds: readonly string[];
}
