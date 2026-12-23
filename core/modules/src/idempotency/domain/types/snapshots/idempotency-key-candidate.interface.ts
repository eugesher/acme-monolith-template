import type { Nullable } from '@acme-libs/toolkit';
import type { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';

export interface IIdempotencyKeyCandidate {
  readonly scope: string;
  readonly key: string;
  readonly requestFingerprint: string;
  readonly status: IdempotencyStatusEnum;
  readonly responseBody: Nullable<string>;
}
