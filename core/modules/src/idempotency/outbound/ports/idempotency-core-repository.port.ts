import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type { IdempotencyKeyAggregate, IIdempotencyKeyCandidate } from '../../domain';
import type { IIdempotencyCoreDeleteExpiredQuery, IIdempotencyCoreFindByKeyQuery } from '../types';

export interface IIdempotencyCoreRepositoryPort {
  findByKey(query: IIdempotencyCoreFindByKeyQuery): Promise<Nullable<IdempotencyKeyAggregate>>;
  insert(candidate: IIdempotencyKeyCandidate): Promise<Nullable<IdempotencyKeyAggregate>>;
  update(claim: IdempotencyKeyAggregate): Promise<Nullable<IdempotencyKeyAggregate>>;
  delete(claim: IdempotencyKeyAggregate): Promise<void>;
  deleteExpired(query: IIdempotencyCoreDeleteExpiredQuery): Promise<number>;
}

export const IDEMPOTENCY_CORE_REPOSITORY_PORT: PortToken<IIdempotencyCoreRepositoryPort> = Symbol(
  'IDEMPOTENCY_CORE_REPOSITORY_PORT',
);
