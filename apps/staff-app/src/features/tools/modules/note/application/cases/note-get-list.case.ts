import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import type { INoteReadRepositoryPort, INoteSummaryView } from '../../outbound';
import type { INoteGetListCommand } from '../types';

export class NoteGetListCase {
  constructor(private readonly readRepository: INoteReadRepositoryPort) {}

  public async execute(command: INoteGetListCommand): Promise<IPage<INoteSummaryView>> {
    const { subjectType, subjectId, resolved, authorId } = command;
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.readRepository.list({
      limit,
      offset,
      subjectType,
      subjectId,
      resolved,
      authorId,
    });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
