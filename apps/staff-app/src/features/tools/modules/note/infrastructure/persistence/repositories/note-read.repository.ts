import { Injectable, type ClassProvider } from '@nestjs/common';

import type { Nullable } from '@acme-libs/toolkit';
import type { Note } from '@acme-staff/common/entities';

import {
  NOTE_READ_REPOSITORY_PORT,
  type INoteListQuery,
  type INoteListRevisionsQuery,
  type INoteOwnedQuery,
  type INoteReadRepositoryPort,
  type INoteRevisionView,
  type INoteSummaryView,
  type INoteView,
} from '../../../outbound';
import { NotePersistenceHost } from '../host/note-persistence.host';

@Injectable()
export class NoteReadRepository extends NotePersistenceHost implements INoteReadRepositoryPort {
  public static readonly PROVIDER: ClassProvider<INoteReadRepositoryPort> = {
    provide: NOTE_READ_REPOSITORY_PORT,
    useClass: NoteReadRepository,
  };

  public async list(query: INoteListQuery): Promise<[INoteSummaryView[], number]> {
    const [noteRows, total] = await this.createNoteBuilder().forList(query).getManyAndCount();

    return [noteRows.map((noteRow) => NoteReadRepository.toSummaryView(noteRow)), total];
  }

  public async listRevisions(
    query: INoteListRevisionsQuery,
  ): Promise<[INoteRevisionView[], number]> {
    const [noteRevisionRows, total] = await this.createNoteRevisionBuilder()
      .forList(query)
      .getManyAndCount();
    const revisions = noteRevisionRows.map(
      ({
        id,
        noteId,
        noteVersion,
        titleBefore,
        titleAfter,
        bodyBefore,
        bodyAfter,
        editorId,
        correlationId,
        recordedAt,
      }) => ({
        id,
        noteId,
        noteVersion,
        titleBefore,
        titleAfter,
        bodyBefore,
        bodyAfter,
        editorId,
        correlationId,
        recordedAt: recordedAt.toISOString(),
      }),
    );

    return [revisions, total];
  }

  public async findOwned(query: INoteOwnedQuery): Promise<Nullable<INoteView>> {
    const noteRow = await this.createNoteBuilder().forOwned(query).getOne();

    return noteRow && { ...NoteReadRepository.toSummaryView(noteRow), body: noteRow.body };
  }

  private static toSummaryView(noteRow: Note): INoteSummaryView {
    const { id, subjectType, subjectId, title, authorId, resolved, version, createdAt, updatedAt } =
      noteRow;

    return {
      id,
      subjectType,
      subjectId,
      title,
      authorId,
      resolved,
      version,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
  }
}
