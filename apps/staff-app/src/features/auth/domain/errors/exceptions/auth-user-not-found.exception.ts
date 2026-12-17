import { AuthExceptionCodeEnum } from '../codes/auth-exception-code.enum';
import { AuthBaseException } from './base/auth-base.exception';

export class AuthUserNotFoundException extends AuthBaseException {
  public readonly code = AuthExceptionCodeEnum.AUTH_USER_NOT_FOUND;

  constructor(userId: string, message = `User ${userId} was not found`) {
    super(message);
  }
}
