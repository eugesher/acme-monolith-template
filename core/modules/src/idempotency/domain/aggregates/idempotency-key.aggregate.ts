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
    const row = `Idempotency key ${id}`;

    super(id);

    this.scope = scope;
    this.key = IdempotencyKeyAggregate.stored(row, 'key', IdempotencyKeyAggregate.keyOf(key));
    this.requestFingerprint = requestFingerprint;
    this.status = IdempotencyKeyAggregate.storedOneOf(row, 'status', IdempotencyStatusEnum, status);
    this.responseBody = responseBody;
  }

  public static initCandidate(proposal: IIdempotencyKeyCandidateInit): IIdempotencyKeyCandidate {
    const { scope, requestFingerprint } = proposal;
    const key = IdempotencyKeyAggregate.keyOf(proposal.key);

    if (key === null) {
      throw new Error(
        proposal.key
          ? `IdempotencyKey.key must be at most ${IDEMPOTENCY_KEY_MAX_LENGTH} characters`
          : 'IdempotencyKey.key is required',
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

  public complete(response: object): boolean {
    if (this.status === IdempotencyStatusEnum.COMPLETED) {
      return false;
    }

    this.status = IdempotencyStatusEnum.COMPLETED;
    this.responseBody = JSON.stringify(response);

    return true;
  }

  public toSnapshot(): IIdempotencyKeySnapshot {
    const { id, scope, key, requestFingerprint, status, responseBody } = this;

    return { id, scope, key, requestFingerprint, status, responseBody };
  }

  private static keyOf(raw: string): Nullable<string> {
    return raw.length > 0 && raw.length <= IDEMPOTENCY_KEY_MAX_LENGTH ? raw : null;
  }
}
