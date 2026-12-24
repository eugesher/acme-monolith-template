import { AuthCommonExceptionCodeEnum } from '../codes/auth-common-exception-code.enum';
import { AuthCommonBaseException } from './base/auth-common-base.exception';

export class AuthCommonAccessLostException extends AuthCommonBaseException {
  public readonly code = AuthCommonExceptionCodeEnum.AUTH_ACCESS_LOST;

  constructor(message = 'This change would leave you without access:manage') {
    super(message);
  }
}
