import { DomainException } from '@acme-libs/domain';

import type { RoleExceptionCodeEnum } from '../../codes/role-exception-code.enum';

export abstract class RoleBaseException extends DomainException {
  public abstract override readonly code: RoleExceptionCodeEnum;
}
