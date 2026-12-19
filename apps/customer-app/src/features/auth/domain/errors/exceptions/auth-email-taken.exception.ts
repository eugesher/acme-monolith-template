import { AuthExceptionCodeEnum } from '../codes/auth-exception-code.enum';
import { AuthBaseException } from './base/auth-base.exception';

export class AuthEmailTakenException extends AuthBaseException {
  public readonly code = AuthExceptionCodeEnum.AUTH_EMAIL_TAKEN;

  constructor(message = 'Email is already registered') {
    super(message);
  }
}
