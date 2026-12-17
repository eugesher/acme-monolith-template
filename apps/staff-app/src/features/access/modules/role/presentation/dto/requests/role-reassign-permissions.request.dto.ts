import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsEnum } from 'class-validator';

import { PermissionCodeEnum } from '@acme-libs/kernel';

export class RoleReassignPermissionsRequestDto {
  @ApiProperty({
    enum: PermissionCodeEnum,
    isArray: true,
    example: [PermissionCodeEnum.PRODUCT_READ, PermissionCodeEnum.PRODUCT_WRITE],
    description: 'The codes the role keeps; an empty list clears them',
    maxItems: Object.keys(PermissionCodeEnum).length,
  })
  @IsArray()
  @ArrayMaxSize(Object.keys(PermissionCodeEnum).length)
  @IsEnum(PermissionCodeEnum, { each: true })
  public permissionCodes: PermissionCodeEnum[];
}
