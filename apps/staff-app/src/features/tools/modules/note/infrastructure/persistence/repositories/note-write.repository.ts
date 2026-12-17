import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  NOTE_WRITE_REPOSITORY_PORT,
  type INoteWriteRepositoryPort,
  type INoteWriteUpdateQuery,
} from '../../../outbound';
import { NotePersistenceHost } from '../host/note-persistence.host';

@Injectable()
export class NoteWriteRepository extends NotePersistenceHost implements INoteWriteRepositoryPort {
  public static readonly PROVIDER: ClassProvider<INoteWriteRepositoryPort> = {
    provide: NOTE_WRITE_REPOSITORY_PORT,
    useClass: NoteWriteRepository,
  };

  public async update(query: INoteWriteUpdateQuery): Promise<boolean> {
    const { id, versionAsRead, title, body, resolved, version } = query;
    const updateResult = await this.noteRepository.update(
      { id, version: versionAsRead },
      { title, body, resolved, version },
    );

    return updateResult.affected === 1;
  }
}
