import { RoleExceptionCodeEnum } from '../codes/role-exception-code.enum';
import { RoleBaseException } from './base/role-base.exception';

export class RoleNameTakenException extends RoleBaseException {
  public readonly code = RoleExceptionCodeEnum.ROLE_NAME_TAKEN;

  constructor(name: string, message = `Role name ${name} is already taken`) {
    super(message);
  }
}
