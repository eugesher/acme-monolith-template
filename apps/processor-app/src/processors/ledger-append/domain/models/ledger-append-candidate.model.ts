import {
  LedgerAppendActionRequiredException,
  LedgerAppendInstantInvalidException,
  LedgerAppendOperationKeyRequiredException,
} from '../errors';
import { LedgerAppendInstantValue } from '../values/ledger-append-instant.value';
import type {
  ILedgerAppendCandidate,
  ILedgerAppendCandidateInit,
  ILedgerAppendCandidateLoggerPayload,
} from '../types';

export class LedgerAppendCandidateModel {
  public static initCandidate(proposal: ILedgerAppendCandidateInit): ILedgerAppendCandidate {
    const {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      correlationId,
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
      correlationId,
      occurredAt: instant.toDate(),
    };
  }

  public static toLoggerPayload(
    id: string,
    candidate: ILedgerAppendCandidate,
  ): ILedgerAppendCandidateLoggerPayload {
    return { id, operationKey: candidate.operationKey };
  }
}
