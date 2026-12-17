import { Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { NoteResolveModel } from '../../domain';
import { NoteWriteService } from '../services/note-write.service';
import type { INoteResolveCommand, INoteView } from '../types';

@Injectable()
export class NoteResolveCase {
  constructor(
    private readonly writeService: NoteWriteService,
    @InjectPinoLogger(NoteResolveCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: INoteResolveCommand): Promise<INoteView> {
    const { noteId, authorId, expectedVersion } = command;
    const writeResult = await this.writeService.write(
      { noteId, authorId, expectedVersion },
      NoteResolveModel.reconstitute,
      (note) => note.resolve(),
    );
    const { note, answer: isResolved } = writeResult;
    const noteLoggerPayload = note.toLoggerPayload();

    if (!isResolved) {
      this.logger.info(noteLoggerPayload, 'Note resolve was a no-op');

      return note.toSnapshot();
    }

    this.logger.info(noteLoggerPayload, 'Note resolved');

    return note.toSnapshot();
  }
}
