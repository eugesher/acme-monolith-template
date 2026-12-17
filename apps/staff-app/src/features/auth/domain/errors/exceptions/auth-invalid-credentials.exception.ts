import { AuthExceptionCodeEnum } from '../codes/auth-exception-code.enum';
import { AuthBaseException } from './base/auth-base.exception';

export class AuthInvalidCredentialsException extends AuthBaseException {
  public readonly code = AuthExceptionCodeEnum.AUTH_INVALID_CREDENTIALS;

  constructor(message = 'Invalid credentials') {
    super(message);
  }
}
