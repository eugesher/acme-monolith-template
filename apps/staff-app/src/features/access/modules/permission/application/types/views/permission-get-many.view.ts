import type { PermissionCodeEnum } from '@acme-staff/contracts/auth';

export interface IPermissionGetManyView {
  data: PermissionCodeEnum[];
}
