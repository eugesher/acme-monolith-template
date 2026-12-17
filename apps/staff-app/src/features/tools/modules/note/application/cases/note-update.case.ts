import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { CorrelationContextHelper } from '@acme-libs/observability';

import { NoteUpdateModel } from '../../domain';
import { NOTE_UPDATE_REPOSITORY_PORT, type INoteUpdateRepositoryPort } from '../../outbound';
import { NoteWriteService } from '../services/note-write.service';
import type { INoteUpdateCommand, INoteView } from '../types';

@Injectable()
export class NoteUpdateCase {
  constructor(
    private readonly writeService: NoteWriteService,
    @Inject(NOTE_UPDATE_REPOSITORY_PORT)
    private readonly repository: INoteUpdateRepositoryPort,
    @InjectPinoLogger(NoteUpdateCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: INoteUpdateCommand): Promise<INoteView> {
    const { noteId, title, body, authorId, expectedVersion } = command;
    const writeResult = await this.writeService.write(
      { noteId, authorId, expectedVersion },
      NoteUpdateModel.reconstitute,
      (note) => note.update({ title, body }),
      (note) => this.insertRevision(note, authorId),
    );
    const { note, answer: isUpdated } = writeResult;
    const noteLoggerPayload = note.toLoggerPayload();

    if (!isUpdated) {
      this.logger.info(noteLoggerPayload, 'Note update was a no-op');

      return note.toSnapshot();
    }

    this.logger.info(noteLoggerPayload, 'Note updated');

    return note.toSnapshot();
  }

  private async insertRevision(note: NoteUpdateModel, editorId: string): Promise<void> {
    const correlationId = CorrelationContextHelper.current(NoteUpdateCase.name);
    const noteRevisionInsertPayload = note.toRevisionInsertPayload({ editorId, correlationId });

    await this.repository.insertRevision(noteRevisionInsertPayload);
  }
}
