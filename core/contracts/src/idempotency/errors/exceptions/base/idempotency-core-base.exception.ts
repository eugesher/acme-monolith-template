import { DomainException } from '@acme-libs/domain';

import type { IdempotencyCoreExceptionCodeEnum } from '../../codes/idempotency-core-exception-code.enum';

export abstract class IdempotencyCoreBaseException extends DomainException {
  public abstract override readonly code: IdempotencyCoreExceptionCodeEnum;
}
