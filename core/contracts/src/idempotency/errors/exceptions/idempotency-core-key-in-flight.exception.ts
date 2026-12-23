import { IdempotencyCoreExceptionCodeEnum } from '../codes/idempotency-core-exception-code.enum';
import { IdempotencyCoreBaseException } from './base/idempotency-core-base.exception';

export class IdempotencyCoreKeyInFlightException extends IdempotencyCoreBaseException {
  public readonly code = IdempotencyCoreExceptionCodeEnum.IDEMPOTENCY_KEY_IN_FLIGHT;

  constructor(
    message = 'The request under this Idempotency-Key is still being processed, retry shortly',
  ) {
    super(message);
  }
}
