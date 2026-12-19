import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { NoteDeleteModel } from '../../domain';
import { NOTE_DELETE_REPOSITORY_PORT, type INoteDeleteRepositoryPort } from '../../outbound';
import { NoteAccessService } from '../services/note-access.service';
import type { INoteDeleteCommand } from '../types';

@Injectable()
export class NoteDeleteCase {
  constructor(
    private readonly accessService: NoteAccessService,
    @Inject(NOTE_DELETE_REPOSITORY_PORT)
    private readonly repository: INoteDeleteRepositoryPort,
    @InjectPinoLogger(NoteDeleteCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: INoteDeleteCommand): Promise<void> {
    const { noteId, authorId, expectedVersion } = command;
    const note = await this.accessService.loadOwned(
      { noteId, authorId },
      NoteDeleteModel.reconstitute,
    );

    note.assertExpectedVersion(expectedVersion);

    const noteDeletePayload = note.toDeletePayload(expectedVersion);
    const isDeleted = await this.repository.delete(noteDeletePayload);

    if (!isDeleted) {
      const currentNote = await this.accessService.loadOwned(
        { noteId, authorId },
        NoteDeleteModel.reconstitute,
      );

      currentNote.assertExpectedVersion(expectedVersion);
    }

    const noteLoggerPayload = note.toLoggerPayload();

    this.logger.info(noteLoggerPayload, 'Note deleted');
  }
}
