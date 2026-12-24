import type { PermissionCodeEnum } from '../enums/permission-code.enum';

export interface IAuthCommonIdentityView {
  id: string;
  email: string;
  roles: readonly { id: string; name: string }[];
  permissionCodes: readonly PermissionCodeEnum[];
}
