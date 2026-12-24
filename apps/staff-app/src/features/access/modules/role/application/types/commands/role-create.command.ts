import type { Maybe } from '@acme-libs/toolkit';
import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IRoleCreateCommand {
  name: string;
  description: Maybe<string>;
  permissionCodes: PermissionCodeEnum[];
}
