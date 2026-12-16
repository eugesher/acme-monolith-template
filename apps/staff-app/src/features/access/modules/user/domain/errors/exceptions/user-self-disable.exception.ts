import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';

import { UserBaseException } from './base/user-base.exception';

export class UserSelfDisableException extends UserBaseException {
  public readonly code = IdentityExceptionCodeEnum.AUTH_SELF_DISABLE;

  constructor(message = 'You cannot disable yourself') {
    super(message);
  }
}
