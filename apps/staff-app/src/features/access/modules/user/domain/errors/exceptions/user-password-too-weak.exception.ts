import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserPasswordTooWeakException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_PASSWORD_TOO_WEAK;

  constructor(minLength: number, message = `Password must be at least ${minLength} characters`) {
    super(message);
  }
}
