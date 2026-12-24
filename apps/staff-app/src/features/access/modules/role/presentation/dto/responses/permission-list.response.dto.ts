import { ApiProperty } from '@nestjs/swagger';

import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export class PermissionListResponseDto {
  @ApiProperty({
    readOnly: true,
    enum: PermissionCodeEnum,
    isArray: true,
    example: [PermissionCodeEnum.PRODUCT_READ, PermissionCodeEnum.PRODUCT_WRITE],
  })
  public data: readonly PermissionCodeEnum[];
}
