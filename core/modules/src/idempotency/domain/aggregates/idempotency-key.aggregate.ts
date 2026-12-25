import { Entity } from '@acme-libs/domain';
import { IDEMPOTENCY_KEY_MAX_LENGTH } from '@acme-libs/kernel';
import { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';
import type { Nullable } from '@acme-libs/toolkit';

import type {
  IIdempotencyKeyCandidate,
  IIdempotencyKeyCandidateInit,
  IIdempotencyKeyReconstitute,
  IIdempotencyKeySnapshot,
} from '../types';

export class IdempotencyKeyAggregate extends Entity {
  private status: IdempotencyStatusEnum;
  private responseBody: Nullable<string>;
  private readonly scope: string;
  private readonly key: string;
  private readonly requestFingerprint: string;

  public get isCompleted(): boolean {
    return this.status === IdempotencyStatusEnum.COMPLETED && this.responseBody !== null;
  }

  public get response(): unknown {
    const response: unknown = this.responseBody === null ? null : JSON.parse(this.responseBody);

    return response;
  }

  private constructor(record: IIdempotencyKeyReconstitute) {
    const { id, scope, key, requestFingerprint, status, responseBody } = record;

    super(id);

    this.scope = scope;
    this.key = key;
    this.requestFingerprint = requestFingerprint;
    this.status = status;
    this.responseBody = responseBody;
  }

  public static initCandidate(proposal: IIdempotencyKeyCandidateInit): IIdempotencyKeyCandidate {
    const { scope, key, requestFingerprint } = proposal;

    if (key.length === 0) {
      throw new Error('IdempotencyKey.key is required');
    }

    if (key.length > IDEMPOTENCY_KEY_MAX_LENGTH) {
      throw new Error(
        `IdempotencyKey.key must be at most ${IDEMPOTENCY_KEY_MAX_LENGTH} characters`,
      );
    }

    return {
      scope,
      key,
      requestFingerprint,
      status: IdempotencyStatusEnum.IN_FLIGHT,
      responseBody: null,
    };
  }

  public static reconstitute(record: IIdempotencyKeyReconstitute): IdempotencyKeyAggregate {
    return new IdempotencyKeyAggregate(record);
  }

  public isSameRequest(requestFingerprint: string): boolean {
    return this.requestFingerprint === requestFingerprint;
  }

  public complete(response: object): void {
    this.status = IdempotencyStatusEnum.COMPLETED;
    this.responseBody = JSON.stringify(response);
  }

  public toSnapshot(): IIdempotencyKeySnapshot {
    const { id, scope, key, requestFingerprint, status, responseBody } = this;

    return { id, scope, key, requestFingerprint, status, responseBody };
  }
}
