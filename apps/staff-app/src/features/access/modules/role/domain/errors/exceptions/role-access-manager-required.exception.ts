import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';

import { RoleBaseException } from './base/role-base.exception';

export class RoleAccessManagerRequiredException extends RoleBaseException {
  public readonly code = IdentityExceptionCodeEnum.AUTH_ACCESS_MANAGER_REQUIRED;

  constructor(message = 'At least one active user must keep access:manage') {
    super(message);
  }
}
