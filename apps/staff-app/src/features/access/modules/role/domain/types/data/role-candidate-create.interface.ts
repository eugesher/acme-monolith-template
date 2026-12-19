import type { PermissionCodeEnum } from '@acme-libs/kernel';
import type { Maybe } from '@acme-libs/toolkit';

export interface IRoleCandidateCreate {
  name: string;
  description: Maybe<string>;
  permissionCodes: PermissionCodeEnum[];
}
