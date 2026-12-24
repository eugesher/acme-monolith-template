import { Injectable, type ClassProvider } from '@nestjs/common';

import {
  LEDGER_READ_REPOSITORY_PORT,
  type ILedgerEntryView,
  type ILedgerListQuery,
  type ILedgerReadRepositoryPort,
} from '../../../outbound';
import { LedgerPersistenceHost } from '../host/ledger-persistence.host';

@Injectable()
export class LedgerReadRepository
  extends LedgerPersistenceHost
  implements ILedgerReadRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ILedgerReadRepositoryPort> = {
    provide: LEDGER_READ_REPOSITORY_PORT,
    useClass: LedgerReadRepository,
  };

  public async list(query: ILedgerListQuery): Promise<[ILedgerEntryView[], number]> {
    const [entryRows, total] = await this.createLedgerEntryBuilder()
      .forList(query)
      .getManyAndCount();
    const entries = entryRows.map((entryRow) => ({
      id: entryRow.id,
      operationKey: entryRow.operationKey,
      subjectType: entryRow.subjectType,
      subjectId: entryRow.subjectId,
      action: entryRow.action,
      actorType: entryRow.actorType,
      actorId: entryRow.actorId,
      payload: entryRow.payload,
      correlationId: entryRow.correlationId,
      occurredAt: entryRow.occurredAt.toISOString(),
      recordedAt: entryRow.recordedAt.toISOString(),
    }));

    return [entries, total];
  }
}
