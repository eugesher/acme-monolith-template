import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { OccRetryHelper } from '@acme-libs/toolkit';

import {
  NoteVersionConflictException,
  NoteVersionMismatchException,
  type INoteReconstitute,
  type INoteUpdatePayload,
  type NoteAggregate,
} from '../../domain';
import {
  NOTE_OCC_RETRY_ATTEMPTS_TOKEN,
  NOTE_TRANSACTION_PORT,
  NOTE_WRITE_REPOSITORY_PORT,
  type INoteTransactionPort,
  type INoteWriteRepositoryPort,
} from '../../outbound';
import { NoteWriteConflictError } from '../errors/note-write-conflict.error';
import { NoteAccessService } from './note-access.service';
import type { INoteWriteCommand, INoteWriteView } from '../types';

@Injectable()
export class NoteWriteService {
  constructor(
    private readonly accessService: NoteAccessService,
    @Inject(NOTE_WRITE_REPOSITORY_PORT)
    private readonly repository: INoteWriteRepositoryPort,
    @Inject(NOTE_TRANSACTION_PORT)
    private readonly transaction: INoteTransactionPort,
    @Inject(NOTE_OCC_RETRY_ATTEMPTS_TOKEN)
    private readonly occRetryAttempts: number,
    @InjectPinoLogger(NoteWriteService.name)
    private readonly logger: PinoLogger,
  ) {}

  public async write<TNote extends NoteAggregate, TAnswer>(
    command: INoteWriteCommand,
    reconstitute: (record: INoteReconstitute) => TNote,
    mutate: (note: TNote) => TAnswer,
    afterUpdate?: (note: TNote) => Promise<void>,
  ): Promise<INoteWriteView<TNote, TAnswer>> {
    const { noteId, expectedVersion } = command;
    const maxAttempts = expectedVersion === undefined ? this.occRetryAttempts : 1;

    return await OccRetryHelper.run(
      () => this.attempt(command, reconstitute, mutate, afterUpdate),
      {
        subject: 'Note',
        logger: this.logger,
        maxAttempts,
        isConflict: (error): error is NoteWriteConflictError =>
          error instanceof NoteWriteConflictError,
        retryContext: (conflict) => ({ id: noteId, version: conflict.currentVersion }),
        exhaustedContext: () => ({ id: noteId }),
        onExhausted: (conflict, attempts) => {
          if (expectedVersion !== undefined) {
            throw new NoteVersionMismatchException(
              noteId,
              expectedVersion,
              conflict.currentVersion,
            );
          }

          throw new NoteVersionConflictException(noteId, attempts, conflict.currentVersion);
        },
      },
    );
  }

  private async attempt<TNote extends NoteAggregate, TAnswer>(
    command: INoteWriteCommand,
    reconstitute: (record: INoteReconstitute) => TNote,
    mutate: (note: TNote) => TAnswer,
    afterUpdate?: (note: TNote) => Promise<void>,
  ): Promise<INoteWriteView<TNote, TAnswer>> {
    const { noteId, authorId, expectedVersion } = command;
    const note = await this.accessService.loadOwned({ noteId, authorId }, reconstitute);

    note.assertExpectedVersion(expectedVersion);

    const versionAsRead = note.version;
    const answer = mutate(note);

    if (note.version === versionAsRead) {
      return { note, answer };
    }

    const noteUpdatePayload = note.toUpdatePayload(versionAsRead);
    const savedNote = await this.transaction.run(() =>
      this.save(command, noteUpdatePayload, reconstitute, async () => await afterUpdate?.(note)),
    );

    return { note: savedNote, answer };
  }

  private async save<TNote extends NoteAggregate>(
    command: INoteWriteCommand,
    noteUpdatePayload: INoteUpdatePayload,
    reconstitute: (record: INoteReconstitute) => TNote,
    afterUpdate: () => Promise<void>,
  ): Promise<TNote> {
    const { noteId, authorId } = command;
    const isUpdated = await this.repository.update(noteUpdatePayload);

    if (!isUpdated) {
      const currentNote = await this.accessService.loadOwned({ noteId, authorId }, reconstitute);

      throw new NoteWriteConflictError(noteId, currentNote.version);
    }

    await afterUpdate();

    return await this.accessService.loadOwned({ noteId, authorId }, reconstitute);
  }
}
