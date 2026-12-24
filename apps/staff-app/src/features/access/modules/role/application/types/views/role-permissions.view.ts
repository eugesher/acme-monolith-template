import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRolePermissionsView {
  data: readonly PermissionCodeEnum[];
}
