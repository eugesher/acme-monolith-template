import { RoleExceptionCodeEnum } from '../codes/role-exception-code.enum';
import { RoleBaseException } from './base/role-base.exception';

export class RoleNotFoundException extends RoleBaseException {
  public readonly code = RoleExceptionCodeEnum.ROLE_NOT_FOUND;

  constructor(roleId: string, message = `Role ${roleId} was not found`) {
    super(message);
  }
}
