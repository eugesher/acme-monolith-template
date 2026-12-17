import type { IIdempotencyCoreCompleteUpdateQuery } from '../types';

export interface IIdempotencyCoreCompleteRepositoryPort {
  update(query: IIdempotencyCoreCompleteUpdateQuery): Promise<boolean>;
}

export const IDEMPOTENCY_CORE_COMPLETE_REPOSITORY_PORT = Symbol(
  'IDEMPOTENCY_CORE_COMPLETE_REPOSITORY_PORT',
);
