import type { Nullable } from '@acme-libs/toolkit';

import type {
  IIdempotencyCoreClaimFindByKeyQuery,
  IIdempotencyCoreClaimInsertQuery,
  IIdempotencyCoreClaimRecord,
} from '../types';

export interface IIdempotencyCoreClaimRepositoryPort {
  insert(query: IIdempotencyCoreClaimInsertQuery): Promise<Nullable<string>>;
  findByKey(
    query: IIdempotencyCoreClaimFindByKeyQuery,
  ): Promise<Nullable<IIdempotencyCoreClaimRecord>>;
}

export const IDEMPOTENCY_CORE_CLAIM_REPOSITORY_PORT = Symbol(
  'IDEMPOTENCY_CORE_CLAIM_REPOSITORY_PORT',
);
