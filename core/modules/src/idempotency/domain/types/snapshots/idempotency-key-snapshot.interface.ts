import type { IIdempotencyKeyCandidate } from './idempotency-key-candidate.interface';

export interface IIdempotencyKeySnapshot extends IIdempotencyKeyCandidate {
  readonly id: string;
}
