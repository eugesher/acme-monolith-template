import type { Nullable } from '@acme-libs/toolkit';
import type { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';

export interface IIdempotencyKeyReconstitute {
  id: string;
  scope: string;
  key: string;
  requestFingerprint: string;
  status: IdempotencyStatusEnum;
  responseBody: Nullable<string>;
}
