import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';

import { UserBaseException } from './base/user-base.exception';

export class UserOwnAccessLostException extends UserBaseException {
  public readonly code = IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST;

  constructor(message = 'This change would leave you without access:manage') {
    super(message);
  }
}
