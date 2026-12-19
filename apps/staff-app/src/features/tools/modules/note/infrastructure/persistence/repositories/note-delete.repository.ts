import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  NOTE_DELETE_REPOSITORY_PORT,
  type INoteDeleteQuery,
  type INoteDeleteRepositoryPort,
} from '../../../outbound';
import { NotePersistenceHost } from '../host/note-persistence.host';

@Injectable()
export class NoteDeleteRepository extends NotePersistenceHost implements INoteDeleteRepositoryPort {
  public static readonly PROVIDER: ClassProvider<INoteDeleteRepositoryPort> = {
    provide: NOTE_DELETE_REPOSITORY_PORT,
    useClass: NoteDeleteRepository,
  };

  public async delete(query: INoteDeleteQuery): Promise<boolean> {
    const { id, versionAsRead } = query;
    const deleteResult = await this.noteRepository.softDelete(
      versionAsRead === undefined ? { id } : { id, version: versionAsRead },
    );

    return deleteResult.affected === 1;
  }
}
