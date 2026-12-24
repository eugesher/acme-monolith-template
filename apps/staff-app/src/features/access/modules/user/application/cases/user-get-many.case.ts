import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import type { IUserReadRepositoryPort, IUserView } from '../../outbound';
import type { IUserGetManyCommand } from '../types';

export class UserGetManyCase {
  constructor(private readonly readRepository: IUserReadRepositoryPort) {}

  public async execute(command: IUserGetManyCommand): Promise<IPage<IUserView>> {
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.readRepository.list({ limit, offset });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
