import { AuthCommonAccessLostException, PermissionCodeEnum } from '@acme-staff/contracts/auth';

import type { IAuthAccessRole } from '../types';

export class AuthAccessPolicy {
  public static permissionCodesOf(roles: readonly IAuthAccessRole[]): PermissionCodeEnum[] {
    const codes = roles.flatMap((role) => role.permissionCodes);

    return [...new Set(codes)].sort();
  }

  public static assertManages(roles: readonly IAuthAccessRole[]): void {
    const codes = AuthAccessPolicy.permissionCodesOf(roles);

    if (!codes.includes(PermissionCodeEnum.ACCESS_MANAGE)) {
      throw new AuthCommonAccessLostException();
    }
  }
}
