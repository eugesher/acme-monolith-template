import { Injectable, type ClassProvider } from '@nestjs/common';
import type { QueryDeepPartialEntity } from 'typeorm';

import { MysqlErrorHelper } from '@acme-libs/database';
import { CorrelationContextHelper } from '@acme-libs/observability';
import type { Nullable } from '@acme-libs/toolkit';
import type { LedgerEntry } from '@acme-core/entities';

import { LedgerEntryAggregate, type ILedgerEntryCandidate } from '../../../domain';
import { LEDGER_APPEND_REPOSITORY_PORT, type ILedgerAppendRepositoryPort } from '../../../outbound';
import { LedgerAppendPersistenceHost } from '../host/ledger-append-persistence.host';

@Injectable()
export class LedgerAppendRepository
  extends LedgerAppendPersistenceHost
  implements ILedgerAppendRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<ILedgerAppendRepositoryPort> = {
    provide: LEDGER_APPEND_REPOSITORY_PORT,
    useClass: LedgerAppendRepository,
  };

  public async insert(candidate: ILedgerEntryCandidate): Promise<Nullable<LedgerEntryAggregate>> {
    const { operationKey } = candidate;
    const correlationId = CorrelationContextHelper.current(LedgerAppendRepository.name);
    const payload = candidate.payload as QueryDeepPartialEntity<LedgerEntry>['payload'];
    const entryId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.ledgerEntryRepository.insertOne({ ...candidate, payload, correlationId }),
    );

    return entryId === null
      ? null
      : LedgerEntryAggregate.reconstitute({ id: entryId, operationKey });
  }

  public async findByOperationKey(operationKey: string): Promise<LedgerEntryAggregate> {
    const entryRow = await this.createLedgerEntryBuilder()
      .forOperationKey(operationKey)
      .getOneOrFail();

    return LedgerEntryAggregate.reconstitute({
      id: entryRow.id,
      operationKey: entryRow.operationKey,
    });
  }
}
