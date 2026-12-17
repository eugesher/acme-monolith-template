import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserEmailTakenException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_EMAIL_TAKEN;

  constructor(message = 'Email is already registered') {
    super(message);
  }
}
