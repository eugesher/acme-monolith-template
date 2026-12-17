import { DomainException } from '@acme-libs/domain';

import type { UserExceptionCodeEnum } from '../../codes/user-exception-code.enum';

export abstract class UserBaseException extends DomainException {
  public abstract override readonly code: UserExceptionCodeEnum;
}
