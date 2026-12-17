import { UserExceptionCodeEnum } from '../codes/user-exception-code.enum';
import { UserBaseException } from './base/user-base.exception';

export class UserRoleNotFoundException extends UserBaseException {
  public readonly code = UserExceptionCodeEnum.USER_ROLE_NOT_FOUND;

  constructor(missingRoleIds: string[], message = 'Some of the roles do not exist') {
    super(message, { missingRoleIds });
  }
}
