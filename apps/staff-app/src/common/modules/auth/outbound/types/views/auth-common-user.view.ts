import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IAuthCommonUserView {
  id: string;
  email: string;
  roles: readonly {
    id: string;
    name: string;
    permissionCodes: readonly PermissionCodeEnum[];
  }[];
}
