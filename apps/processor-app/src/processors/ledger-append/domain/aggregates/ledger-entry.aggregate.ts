import { Entity } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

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

    this.operationKey = LedgerEntryAggregate.stored(
      `Ledger entry ${id}`,
      'operationKey',
      LedgerEntryAggregate.filled(operationKey),
    );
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
    const key = LedgerEntryAggregate.filled(operationKey);
    const verb = LedgerEntryAggregate.filled(action);

    if (key === null) {
      throw new LedgerAppendOperationKeyRequiredException();
    }

    if (verb === null) {
      throw new LedgerAppendActionRequiredException();
    }

    if (!LedgerAppendInstantValue.EXPLICIT_ZONE.test(occurredAt)) {
      throw new LedgerAppendInstantInvalidException(
        occurredAt,
        `occurredAt must be an ISO-8601 instant with an explicit timezone offset, got ${occurredAt}`,
      );
    }

    const instant = LedgerAppendInstantValue.create(occurredAt);

    if (!instant) {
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
      occurredAt: instant.date,
    };
  }

  public static reconstitute(record: ILedgerEntryReconstitute): LedgerEntryAggregate {
    return new LedgerEntryAggregate(record);
  }

  public toSnapshot(): ILedgerEntrySnapshot {
    const { id, operationKey } = this;

    return { id, operationKey };
  }

  private static filled(raw: string): Nullable<string> {
    return raw.trim() || null;
  }
}
