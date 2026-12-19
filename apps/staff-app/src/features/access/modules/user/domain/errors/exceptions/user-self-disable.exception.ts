import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserSelfDisableException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_SELF_DISABLE;

  constructor(message = 'You cannot disable yourself') {
    super(message);
  }
}
