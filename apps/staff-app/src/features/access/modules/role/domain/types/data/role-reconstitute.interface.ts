import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IRoleReconstitute {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  rolePermissions: { code: PermissionCodeEnum }[];
}
