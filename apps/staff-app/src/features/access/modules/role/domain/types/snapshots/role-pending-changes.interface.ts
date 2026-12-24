import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRolePendingChanges {
  readonly addedCodes: readonly PermissionCodeEnum[];
  readonly removedCodes: readonly PermissionCodeEnum[];
}
