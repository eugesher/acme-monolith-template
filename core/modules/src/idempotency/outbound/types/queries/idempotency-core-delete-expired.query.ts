import type { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';

export interface IIdempotencyCoreDeleteExpiredQuery {
  createdBefore: Date;
  status?: IdempotencyStatusEnum;
}
