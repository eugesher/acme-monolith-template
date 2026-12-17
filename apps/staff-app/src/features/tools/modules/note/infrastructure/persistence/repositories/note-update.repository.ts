import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  NOTE_UPDATE_REPOSITORY_PORT,
  type INoteUpdateInsertRevisionQuery,
  type INoteUpdateRepositoryPort,
} from '../../../outbound';
import { NotePersistenceHost } from '../host/note-persistence.host';

@Injectable()
export class NoteUpdateRepository extends NotePersistenceHost implements INoteUpdateRepositoryPort {
  public static readonly PROVIDER: ClassProvider<INoteUpdateRepositoryPort> = {
    provide: NOTE_UPDATE_REPOSITORY_PORT,
    useClass: NoteUpdateRepository,
  };

  public async insertRevision(query: INoteUpdateInsertRevisionQuery): Promise<void> {
    await this.noteRevisionRepository.insert(query);
  }
}
