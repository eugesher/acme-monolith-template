import { DomainException } from '@acme-libs/domain';

import type { AuthCommonExceptionCodeEnum } from '../../codes/auth-common-exception-code.enum';

export abstract class AuthCommonBaseException extends DomainException {
  public abstract override readonly code: AuthCommonExceptionCodeEnum;
}
