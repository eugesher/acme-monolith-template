import type { IdempotencyStatusEnum } from '@acme-libs/kernel';
import type { Nullable } from '@acme-libs/toolkit';

export interface IIdempotencyCoreClaimCandidate {
  readonly scope: string;
  readonly idempotencyKey: string;
  readonly requestFingerprint: string;
  readonly status: IdempotencyStatusEnum;
  readonly responseBody: Nullable<string>;
}
