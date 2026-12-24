import { PermissionCodeEnum } from '@acme-staff/contracts/auth';

import type { IPermissionGetManyView } from '../types';

export class PermissionGetManyCase {
  public execute(): IPermissionGetManyView {
    const data = Object.values(PermissionCodeEnum).sort();

    return { data };
  }
}
