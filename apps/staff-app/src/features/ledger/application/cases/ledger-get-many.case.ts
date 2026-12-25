import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import type { ILedgerEntryView, ILedgerReadRepositoryPort } from '../../outbound';
import type { ILedgerGetManyCommand } from '../types';

export class LedgerGetManyCase {
  constructor(private readonly readRepository: ILedgerReadRepositoryPort) {}

  public async execute(command: ILedgerGetManyCommand): Promise<IPage<ILedgerEntryView>> {
    const { subjectType, subjectId, correlationId } = command;
    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.readRepository.list({
      limit,
      offset,
      subjectType,
      subjectId,
      correlationId,
    });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
