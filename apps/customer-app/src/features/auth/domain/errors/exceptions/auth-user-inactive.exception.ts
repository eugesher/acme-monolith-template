import { AuthExceptionCodeEnum } from '../codes/auth-exception-code.enum';
import { AuthBaseException } from './base/auth-base.exception';

export class AuthUserInactiveException extends AuthBaseException {
  public readonly code = AuthExceptionCodeEnum.AUTH_USER_INACTIVE;

  constructor(customerId: string, message = `Customer ${customerId} is disabled`) {
    super(message);
  }
}
