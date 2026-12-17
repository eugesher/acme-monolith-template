import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IRoleReassignPermissionsLoggerPayload {
  readonly id: string;
  readonly rolePermissions: { readonly code: PermissionCodeEnum }[];
}
