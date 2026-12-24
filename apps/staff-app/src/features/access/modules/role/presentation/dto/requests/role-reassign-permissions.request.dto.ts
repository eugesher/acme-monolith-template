import { IsEnumList } from '@acme-libs/http';
import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export class RoleReassignPermissionsRequestDto {
  @IsEnumList(PermissionCodeEnum, {
    example: [PermissionCodeEnum.PRODUCT_READ, PermissionCodeEnum.PRODUCT_WRITE],
    description: 'The codes the role keeps; an empty list clears them',
    maxItems: Object.keys(PermissionCodeEnum).length,
  })
  public permissionCodes: PermissionCodeEnum[];
}
