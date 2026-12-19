import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IRoleView {
  id: string;
  name: string;
  description: string | null;
  permissionCodes: readonly PermissionCodeEnum[];
  createdAt: string;
}
