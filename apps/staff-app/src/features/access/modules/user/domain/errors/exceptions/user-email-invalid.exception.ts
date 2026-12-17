import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserEmailInvalidException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_EMAIL_INVALID;

  constructor(message = 'User email must be a well-formed address') {
    super(message);
  }
}
