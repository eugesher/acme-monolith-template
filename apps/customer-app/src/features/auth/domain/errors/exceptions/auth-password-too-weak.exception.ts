import { AuthExceptionCodeEnum } from '../codes/auth-exception-code.enum';
import { AuthBaseException } from './base/auth-base.exception';

export class AuthPasswordTooWeakException extends AuthBaseException {
  public readonly code = AuthExceptionCodeEnum.AUTH_PASSWORD_TOO_WEAK;

  constructor(minLength: number, message = `Password must be at least ${minLength} characters`) {
    super(message);
  }
}
