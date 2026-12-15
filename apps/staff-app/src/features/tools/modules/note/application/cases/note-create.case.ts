import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { NoteCreateModel, type INoteCreateCandidate } from '../../domain';
import {
  NOTE_CREATE_REPOSITORY_PORT,
  NOTE_TRANSACTION_PORT,
  type INoteCreateRepositoryPort,
  type INoteTransactionPort,
} from '../../outbound';
import type { INoteCreateCommand, INoteView } from '../types';

@Injectable()
export class NoteCreateCase {
  constructor(
    @Inject(NOTE_CREATE_REPOSITORY_PORT)
    private readonly repository: INoteCreateRepositoryPort,
    @Inject(NOTE_TRANSACTION_PORT)
    private readonly transaction: INoteTransactionPort,
    @InjectPinoLogger(NoteCreateCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: INoteCreateCommand): Promise<INoteView> {
    const { subjectType, subjectId, title, body, authorId } = command;
    const noteCandidate = NoteCreateModel.initCandidate({
      subjectType,
      subjectId,
      title,
      body,
      authorId,
    });
    const createdNote = await this.transaction.run(() => this.create(noteCandidate));
    const noteLoggerPayload = createdNote.toLoggerPayload();

    this.logger.info(noteLoggerPayload, 'Note created');

    return createdNote.toSnapshot();
  }

  private async create(candidate: INoteCreateCandidate): Promise<NoteCreateModel> {
    const noteId = await this.repository.insert(candidate);
    const noteRecord = await this.repository.findInserted(noteId);

    return NoteCreateModel.reconstitute(noteRecord);
  }
}
