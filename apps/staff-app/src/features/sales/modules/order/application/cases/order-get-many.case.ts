import { PaginationHelper, type IPage, type Maybe } from '@acme-libs/toolkit';

import type { IOrderReadRepositoryPort, IOrderSummaryView, IOrderTagPort } from '../../outbound';
import type { IOrderGetManyCommand } from '../types';

export class OrderGetManyCase {
  constructor(
    private readonly readRepository: IOrderReadRepositoryPort,
    private readonly tag: IOrderTagPort,
  ) {}

  public async execute(command: IOrderGetManyCommand): Promise<IPage<IOrderSummaryView>> {
    const { tagId } = command;
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const orderIds = await this.findOrderIds(tagId);

    if (orderIds?.length === 0) {
      return PaginationHelper.toPage({ data: [], page, limit, total: 0 });
    }

    const [data, total] = await this.readRepository.list({ limit, offset, orderIds });

    return PaginationHelper.toPage({ data, page, limit, total });
  }

  private async findOrderIds(tagId: Maybe<string>): Promise<Maybe<string[]>> {
    if (tagId === undefined) {
      return undefined;
    }

    return await this.tag.findOrderIds({ tagId });
  }
}
