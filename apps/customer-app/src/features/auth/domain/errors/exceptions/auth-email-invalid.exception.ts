import { AuthExceptionCodeEnum } from '../codes/auth-exception-code.enum';
import { AuthBaseException } from './base/auth-base.exception';

export class AuthEmailInvalidException extends AuthBaseException {
  public readonly code = AuthExceptionCodeEnum.AUTH_EMAIL_INVALID;

  constructor(message = 'Customer email must be a well-formed address') {
    super(message);
  }
}
