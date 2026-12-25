import { OccRetryHelper, type Nullable } from '@acme-libs/toolkit';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import {
  NoteNotFoundException,
  NoteVersionConflictException,
  NoteVersionMismatchException,
  type NoteAggregate,
} from '../../domain';
import type { INoteRepositoryPort } from '../../outbound';
import type { INoteWriteCommand, INoteWriteView } from '../types';

type Mutate = (note: NoteAggregate) => boolean | Promise<boolean>;
type Announce = (writeView: INoteWriteView) => void | Promise<void>;

class NoteWriteConflictError extends Error {
  constructor(public readonly currentVersion: number) {
    super('The note changed since it was read');
  }
}

export class NoteWriteService {
  private static readonly MAX_ATTEMPTS = 5;

  constructor(
    private readonly repository: INoteRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async write(
    command: INoteWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<INoteWriteView> {
    const { noteId, expectedVersion } = command;

    return await OccRetryHelper.run(() => this.attempt(command, mutate, announce), {
      subject: 'Note',
      logger: this.logger,
      maxAttempts: expectedVersion === undefined ? NoteWriteService.MAX_ATTEMPTS : 1,
      isConflict: (error): error is NoteWriteConflictError =>
        error instanceof NoteWriteConflictError,
      retryContext: (conflict) => ({ id: noteId, version: conflict.currentVersion }),
      exhaustedContext: () => ({ id: noteId }),
      onExhausted: ({ currentVersion }, attempts) => {
        if (expectedVersion !== undefined) {
          throw new NoteVersionMismatchException(noteId, currentVersion);
        }

        throw new NoteVersionConflictException(noteId, attempts, currentVersion);
      },
    });
  }

  private async attempt(
    command: INoteWriteCommand,
    mutate: Mutate,
    announce: Announce,
  ): Promise<INoteWriteView> {
    const { noteId, authorId } = command;
    const readNote = await this.repository.findOwned({ noteId, authorId });
    const note = this.ensureExpected(command, readNote);
    const writeView = await this.transaction.run(() => this.change(note, mutate, announce));

    if (writeView) {
      return writeView;
    }

    const currentNote = await this.repository.findOwned({ noteId, authorId });

    if (!currentNote) {
      throw new NoteNotFoundException(noteId);
    }

    throw new NoteWriteConflictError(currentNote.version);
  }

  private async change(
    note: NoteAggregate,
    mutate: Mutate,
    announce: Announce,
  ): Promise<Nullable<INoteWriteView>> {
    const previous = note.toSnapshot();
    const isChanged = await mutate(note);

    if (!isChanged) {
      return { previous, note: previous, isChanged };
    }

    const storedNote = await this.repository.update(note);

    if (!storedNote) {
      return null;
    }

    const writeView = { previous, note: storedNote.toSnapshot(), isChanged };

    this.transaction.afterCommit(() => announce(writeView));

    return writeView;
  }

  private ensureExpected(command: INoteWriteCommand, note: Nullable<NoteAggregate>): NoteAggregate {
    const { noteId, expectedVersion } = command;

    if (!note) {
      throw new NoteNotFoundException(noteId);
    }

    if (!note.isExpectedVersion(expectedVersion)) {
      throw new NoteVersionMismatchException(noteId, note.version);
    }

    return note;
  }
}
