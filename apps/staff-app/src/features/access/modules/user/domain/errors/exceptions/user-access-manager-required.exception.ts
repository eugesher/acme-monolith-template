import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';

import { UserBaseException } from './base/user-base.exception';

export class UserAccessManagerRequiredException extends UserBaseException {
  public readonly code = IdentityExceptionCodeEnum.AUTH_ACCESS_MANAGER_REQUIRED;

  constructor(message = 'At least one active user must keep access:manage') {
    super(message);
  }
}
