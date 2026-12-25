import { VersionedEntity } from '@acme-libs/domain';
import type { Nullable } from '@acme-libs/toolkit';

import {
  NoteBodyInvalidException,
  NoteResolvedException,
  NoteSubjectInvalidException,
  NoteTitleInvalidException,
  NoteVersionInvalidException,
} from '../errors';
import type {
  INoteCandidate,
  INoteCandidateInit,
  INoteReconstitute,
  INoteRevision,
  INoteSnapshot,
  INoteUpdate,
} from '../types';

export class NoteAggregate extends VersionedEntity {
  public static readonly SUBJECT_TYPE_PATTERN = /^[a-z][a-z-]{1,63}$/;
  public static readonly SUBJECT_ID_MIN_LENGTH = 1;
  public static readonly SUBJECT_ID_MAX_LENGTH = 64;
  public static readonly TITLE_MAX_LENGTH = 100;
  public static readonly BODY_MIN_LENGTH = 1;
  public static readonly BODY_MAX_LENGTH = 4000;

  private title: string;
  private body: string;
  private resolved: boolean;
  private revision: Nullable<INoteRevision> = null;
  private readonly subjectType: string;
  private readonly subjectId: string;
  private readonly authorId: string;
  private readonly createdAt: Date;
  private readonly updatedAt: Date;

  public get pendingChanges(): Nullable<INoteRevision> {
    return this.revision;
  }

  private constructor(record: INoteReconstitute) {
    const {
      id,
      subjectType,
      subjectId,
      title,
      body,
      authorId,
      resolved,
      version,
      createdAt,
      updatedAt,
    } = record;
    const row = `Note ${id}`;

    super(id, NoteAggregate.validVersion(version));

    this.subjectType = NoteAggregate.stored(
      row,
      'subjectType',
      NoteAggregate.subjectTypeOf(subjectType),
    );
    this.subjectId = NoteAggregate.stored(row, 'subjectId', NoteAggregate.subjectIdOf(subjectId));
    this.authorId = authorId;
    this.title = NoteAggregate.stored(row, 'title', NoteAggregate.titleOf(title));
    this.body = NoteAggregate.stored(row, 'body', NoteAggregate.bodyOf(body));
    this.resolved = resolved;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  public static initCandidate(proposal: INoteCandidateInit): INoteCandidate {
    const { subjectType, subjectId, title, body, authorId } = proposal;
    const validSubjectType = NoteAggregate.validSubjectType(subjectType);
    const validSubjectId = NoteAggregate.validSubjectId(subjectId);
    const validBody = NoteAggregate.validBody(body);

    return {
      subjectType: validSubjectType,
      subjectId: validSubjectId,
      title: NoteAggregate.givenTitle(title) ?? NoteAggregate.titleFromBody(validBody),
      body: validBody,
      authorId,
      resolved: false,
    };
  }

  public static reconstitute(record: INoteReconstitute): NoteAggregate {
    return new NoteAggregate(record);
  }

  public update(changes: INoteUpdate): boolean {
    if (this.resolved) {
      throw new NoteResolvedException(this.id);
    }

    const { editorId } = changes;
    const body = changes.body === undefined ? this.body : NoteAggregate.validBody(changes.body);
    const title = NoteAggregate.givenTitle(changes.title) ?? this.title;

    if (body === this.body && title === this.title) {
      return false;
    }

    this.revision = {
      titleBefore: this.title,
      titleAfter: title,
      bodyBefore: this.body,
      bodyAfter: body,
      editorId,
    };
    this.title = title;
    this.body = body;

    return true;
  }

  public resolve(): boolean {
    if (this.resolved) {
      return false;
    }

    this.resolved = true;

    return true;
  }

  public toSnapshot(): INoteSnapshot {
    return {
      id: this.id,
      subjectType: this.subjectType,
      subjectId: this.subjectId,
      title: this.title,
      body: this.body,
      authorId: this.authorId,
      resolved: this.resolved,
      version: this.version,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }

  private static subjectTypeOf(raw: string): Nullable<string> {
    return NoteAggregate.SUBJECT_TYPE_PATTERN.test(raw) ? raw : null;
  }

  private static validSubjectType(raw: string): string {
    const subjectType = NoteAggregate.subjectTypeOf(raw);

    if (subjectType === null) {
      throw new NoteSubjectInvalidException(
        'subjectType',
        'be 2 to 64 lowercase letters and dashes, starting with a letter',
      );
    }

    return subjectType;
  }

  private static subjectIdOf(raw: string): Nullable<string> {
    const subjectId = raw.trim();
    const { length } = Array.from(subjectId);

    return length >= NoteAggregate.SUBJECT_ID_MIN_LENGTH &&
      length <= NoteAggregate.SUBJECT_ID_MAX_LENGTH
      ? subjectId
      : null;
  }

  private static validSubjectId(raw: string): string {
    const subjectId = NoteAggregate.subjectIdOf(raw);

    if (subjectId === null) {
      throw new NoteSubjectInvalidException(
        'subjectId',
        `be a non-empty string of at most ${NoteAggregate.SUBJECT_ID_MAX_LENGTH} characters`,
      );
    }

    return subjectId;
  }

  private static givenTitle(title: INoteUpdate['title']): Nullable<string> {
    return title?.trim() ? NoteAggregate.validTitle(title) : null;
  }

  private static titleFromBody(body: string): string {
    return Array.from(body).slice(0, NoteAggregate.TITLE_MAX_LENGTH).join('').trimEnd();
  }

  private static titleOf(raw: string): Nullable<string> {
    const title = raw.trim();
    const { length } = Array.from(title);

    return length > 0 && length <= NoteAggregate.TITLE_MAX_LENGTH ? title : null;
  }

  private static validTitle(raw: string): string {
    const title = NoteAggregate.titleOf(raw);

    if (title === null) {
      throw new NoteTitleInvalidException(NoteAggregate.TITLE_MAX_LENGTH);
    }

    return title;
  }

  private static bodyOf(raw: string): Nullable<string> {
    const body = raw.trim();
    const { length } = Array.from(body);

    return length >= NoteAggregate.BODY_MIN_LENGTH && length <= NoteAggregate.BODY_MAX_LENGTH
      ? body
      : null;
  }

  private static validBody(raw: string): string {
    const body = NoteAggregate.bodyOf(raw);

    if (body === null) {
      throw new NoteBodyInvalidException(NoteAggregate.BODY_MAX_LENGTH);
    }

    return body;
  }

  private static validVersion(version: number): number {
    if (!VersionedEntity.isValidVersion(version)) {
      throw new NoteVersionInvalidException(version);
    }

    return version;
  }
}
