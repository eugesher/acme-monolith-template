import type { PermissionCodeEnum } from '@acme-libs/kernel';

export interface IRoleSnapshot {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly permissionCodes: readonly PermissionCodeEnum[];
  readonly createdAt: string;
}
