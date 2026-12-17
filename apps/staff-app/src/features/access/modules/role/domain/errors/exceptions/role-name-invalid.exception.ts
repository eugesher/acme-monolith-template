import { RoleExceptionCodeEnum } from '../codes/role-exception-code.enum';
import { RoleBaseException } from './base/role-base.exception';

export class RoleNameInvalidException extends RoleBaseException {
  public readonly code = RoleExceptionCodeEnum.ROLE_NAME_INVALID;

  constructor(
    maxLength: number,
    message = `Role.name must be a non-empty string of at most ${maxLength} characters`,
  ) {
    super(message);
  }
}
