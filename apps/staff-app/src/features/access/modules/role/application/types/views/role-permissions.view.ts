import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IRolePermissionsView {
  data: readonly PermissionCodeEnum[];
}
