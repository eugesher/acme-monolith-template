import type { Nullable } from '@acme-libs/toolkit';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRoleView {
  id: string;
  name: string;
  description: Nullable<string>;
  permissionCodes: readonly PermissionCodeEnum[];
  createdAt: string;
}
