import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import type { ITagReadRepositoryPort, ITagView } from '../../outbound';
import type { ITagGetManyCommand } from '../types';

export class TagGetManyCase {
  constructor(private readonly readRepository: ITagReadRepositoryPort) {}

  public async execute(command: ITagGetManyCommand): Promise<IPage<ITagView>> {
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.readRepository.list({ limit, offset });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
