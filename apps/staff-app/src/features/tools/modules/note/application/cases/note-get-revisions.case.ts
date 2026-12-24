import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import { NoteNotFoundException } from '../../domain';
import type { INoteReadRepositoryPort, INoteRevisionView } from '../../outbound';
import type { INoteGetRevisionsCommand } from '../types';

export class NoteGetRevisionsCase {
  constructor(private readonly readRepository: INoteReadRepositoryPort) {}

  public async execute(command: INoteGetRevisionsCommand): Promise<IPage<INoteRevisionView>> {
    const { noteId, authorId } = command;
    const note = await this.readRepository.findOwned({ noteId, authorId });

    if (!note) {
      throw new NoteNotFoundException(noteId);
    }

    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.readRepository.listRevisions({ limit, offset, noteId });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
