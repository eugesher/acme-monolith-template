import { Injectable } from '@nestjs/common';

import { PermissionCodeEnum } from '@acme-libs/kernel';

import type { IPermissionGetManyView } from '../types';

@Injectable()
export class PermissionGetManyCase {
  public execute(): IPermissionGetManyView {
    const data = Object.values(PermissionCodeEnum).sort();

    return { data };
  }
}
