import { IdentityExceptionCodeEnum } from '@acme-libs/kernel';

import { RoleBaseException } from './base/role-base.exception';

export class RoleOwnAccessLostException extends RoleBaseException {
  public readonly code = IdentityExceptionCodeEnum.AUTH_OWN_ACCESS_LOST;

  constructor(message = 'This change would leave you without access:manage') {
    super(message);
  }
}
