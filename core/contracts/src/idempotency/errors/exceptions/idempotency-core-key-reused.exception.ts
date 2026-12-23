import { IdempotencyCoreExceptionCodeEnum } from '../codes/idempotency-core-exception-code.enum';
import { IdempotencyCoreBaseException } from './base/idempotency-core-base.exception';

export class IdempotencyCoreKeyReusedException extends IdempotencyCoreBaseException {
  public readonly code = IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_REUSED;

  constructor(message = 'The Idempotency-Key was already used with a different request body') {
    super(message);
  }
}
