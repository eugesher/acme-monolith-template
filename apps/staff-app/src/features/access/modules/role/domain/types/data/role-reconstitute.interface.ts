import type { Nullable } from '@acme-libs/toolkit';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRoleReconstitute {
  id: string;
  name: string;
  description: Nullable<string>;
  createdAt: Date;
  permissionCodes: readonly PermissionCodeEnum[];
}
