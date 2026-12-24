import type { Nullable } from '@acme-libs/toolkit';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRoleCandidate {
  readonly name: string;
  readonly description: Nullable<string>;
  readonly permissionCodes: readonly PermissionCodeEnum[];
}
