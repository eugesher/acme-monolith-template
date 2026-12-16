import { ApiResponseProperty } from '@nestjs/swagger';

import { UserStatusEnum } from '@acme-libs/kernel';

export class UserStatusResponseDto {
  @ApiResponseProperty({ example: '4' })
  public id: string;

  @ApiResponseProperty({ enum: UserStatusEnum, example: UserStatusEnum.DISABLED })
  public status: UserStatusEnum;
}
