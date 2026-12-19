import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserNotFoundException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_NOT_FOUND;

  constructor(userId: string, message = `User ${userId} was not found`) {
    super(message);
  }
}
