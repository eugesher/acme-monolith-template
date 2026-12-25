import { Injectable, type ClassProvider } from '@nestjs/common';

import { CorrelationContextHelper } from '@acme-libs/observability';
import type { Nullable } from '@acme-libs/toolkit';

import { NoteAggregate, type INoteCandidate } from '../../../domain';
import {
  NOTE_REPOSITORY_PORT,
  type INoteOwnedQuery,
  type INoteRepositoryPort,
} from '../../../outbound';
import { NotePersistenceHost } from '../host/note-persistence.host';

@Injectable()
export class NoteRepository extends NotePersistenceHost implements INoteRepositoryPort {
  public static readonly PROVIDER: ClassProvider<INoteRepositoryPort> = {
    provide: NOTE_REPOSITORY_PORT,
    useClass: NoteRepository,
  };

  public async findOwned(query: INoteOwnedQuery): Promise<Nullable<NoteAggregate>> {
    const noteRow = await this.createNoteBuilder().forOwned(query).getOne();

    return noteRow && NoteAggregate.reconstitute(noteRow);
  }

  public async lockOwned(query: INoteOwnedQuery): Promise<Nullable<NoteAggregate>> {
    const noteRow = await this.createNoteBuilder().forLockOwned(query).getOne();

    return noteRow && NoteAggregate.reconstitute(noteRow);
  }

  public async insert(candidate: INoteCandidate): Promise<NoteAggregate> {
    const { subjectType, subjectId, title, body, authorId, resolved } = candidate;
    const noteId = await this.noteRepository.insertOne({
      subjectType,
      subjectId,
      title,
      body,
      authorId,
      resolved,
    });

    return await this.findStored(noteId);
  }

  public async update(note: NoteAggregate): Promise<Nullable<NoteAggregate>> {
    const { pendingChanges: revision } = note;
    const { id, title, body, resolved, version } = note.toSnapshot();
    const updateResult = await this.noteRepository.update(
      { id, version },
      { title, body, resolved },
    );

    if (updateResult.affected !== 1) {
      return null;
    }

    const storedNote = await this.findStored(id);

    if (revision) {
      await this.noteRevisionRepository.insert({
        ...revision,
        noteId: id,
        noteVersion: storedNote.version,
        correlationId: CorrelationContextHelper.current(NoteRepository.name),
      });
    }

    return storedNote;
  }

  public async delete(note: NoteAggregate): Promise<void> {
    const { id, version } = note;

    await this.noteRepository.update({ id, version }, { deletedAt: () => 'CURRENT_TIMESTAMP(3)' });
  }

  private async findStored(noteId: string): Promise<NoteAggregate> {
    const noteRow = await this.createNoteBuilder().forOne(noteId).getOneOrFail();

    return NoteAggregate.reconstitute(noteRow);
  }
}
