import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import type { IOrderReadRepositoryPort, IOrderSummaryView } from '../../outbound';
import type { IOrderGetListCommand } from '../types';

export class OrderGetListCase {
  constructor(private readonly readRepository: IOrderReadRepositoryPort) {}

  public async execute(command: IOrderGetListCommand): Promise<IPage<IOrderSummaryView>> {
    const { customerId } = command;
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.readRepository.list({ limit, offset, customerId });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
