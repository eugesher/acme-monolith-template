import { ApiProperty } from '@nestjs/swagger';

import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export class RoleResponseDto {
  @ApiProperty({ readOnly: true, example: '2' })
  public id: string;

  @ApiProperty({ readOnly: true, example: 'editor', maxLength: 64 })
  public name: string;

  @ApiProperty({
    readOnly: true,
    type: String,
    nullable: true,
    example: 'Edits the catalog',
    maxLength: 255,
  })
  public description: string | null;

  @ApiProperty({
    readOnly: true,
    enum: PermissionCodeEnum,
    isArray: true,
    example: [PermissionCodeEnum.PRODUCT_READ, PermissionCodeEnum.PRODUCT_WRITE],
    description: 'Sorted by code',
  })
  public permissionCodes: readonly PermissionCodeEnum[];

  @ApiProperty({ readOnly: true, format: 'date-time', example: '2026-01-01T00:00:00.000Z' })
  public createdAt: string;
}
