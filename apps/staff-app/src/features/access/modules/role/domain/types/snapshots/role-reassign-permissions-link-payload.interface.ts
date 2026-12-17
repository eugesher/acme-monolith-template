import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IRoleReassignPermissionsLinkPayload {
  readonly roleId: string;
  readonly codes: PermissionCodeEnum[];
}
