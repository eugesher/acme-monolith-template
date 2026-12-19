import { DomainException } from '@acme-libs/domain';

import type { AuthExceptionCodeEnum } from '../../codes/auth-exception-code.enum';

export abstract class AuthBaseException extends DomainException {
  public abstract override readonly code: AuthExceptionCodeEnum;
}
