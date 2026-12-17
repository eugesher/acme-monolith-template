import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserOwnAccessLostException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_OWN_ACCESS_LOST;

  constructor(message = 'This change would leave you without access:manage') {
    super(message);
  }
}
