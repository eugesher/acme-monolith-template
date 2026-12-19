import { RoleExceptionCodeEnum } from '../codes/role-exception-code.enum';
import { RoleBaseException } from './base/role-base.exception';

export class RoleOwnAccessLostException extends RoleBaseException {
  public readonly code = RoleExceptionCodeEnum.ROLE_OWN_ACCESS_LOST;

  constructor(message = 'This change would leave you without access:manage') {
    super(message);
  }
}
