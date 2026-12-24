import { Entity } from '@acme-libs/domain';

import {
  LedgerAppendActionRequiredException,
  LedgerAppendInstantInvalidException,
  LedgerAppendOperationKeyRequiredException,
} from '../errors';
import { LedgerAppendInstantValue } from '../values/ledger-append-instant.value';
import type {
  ILedgerEntryCandidate,
  ILedgerEntryCandidateInit,
  ILedgerEntryReconstitute,
  ILedgerEntrySnapshot,
} from '../types';

export class LedgerEntryAggregate extends Entity {
  private readonly operationKey: string;

  private constructor(record: ILedgerEntryReconstitute) {
    const { id, operationKey } = record;

    super(id);

    this.operationKey = operationKey;
  }

  public static initCandidate(proposal: ILedgerEntryCandidateInit): ILedgerEntryCandidate {
    const {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      occurredAt,
    } = proposal;
    const key = operationKey.trim();
    const verb = action.trim();

    if (key.length === 0) {
      throw new LedgerAppendOperationKeyRequiredException();
    }

    if (verb.length === 0) {
      throw new LedgerAppendActionRequiredException();
    }

    const instant = LedgerAppendInstantValue.create(occurredAt);

    if (!instant.hasExplicitZone()) {
      throw new LedgerAppendInstantInvalidException(
        occurredAt,
        `occurredAt must be an ISO-8601 instant with an explicit timezone offset, got ${occurredAt}`,
      );
    }

    if (!instant.isValid()) {
      throw new LedgerAppendInstantInvalidException(occurredAt);
    }

    return {
      operationKey: key,
      subjectType,
      subjectId,
      action: verb,
      actorType,
      actorId,
      payload,
      occurredAt: instant.toDate(),
    };
  }

  public static reconstitute(record: ILedgerEntryReconstitute): LedgerEntryAggregate {
    return new LedgerEntryAggregate(record);
  }

  public toSnapshot(): ILedgerEntrySnapshot {
    const { id, operationKey } = this;

    return { id, operationKey };
  }
}
