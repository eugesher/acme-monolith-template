import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { LedgerEntryAggregate } from '../../domain';
import type { ILedgerAppendRepositoryPort } from '../../outbound';
import type { ILedgerAppendProcessCommand } from '../types';

export class LedgerAppendProcessCase {
  constructor(
    private readonly repository: ILedgerAppendRepositoryPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: ILedgerAppendProcessCommand): Promise<void> {
    this.logger.info(
      { operationKey: command.operationKey, action: command.action },
      'Ledger record received',
    );

    const candidate = LedgerEntryAggregate.initCandidate(command);
    const appendedEntry = await this.repository.insert(candidate);

    if (!appendedEntry) {
      const storedEntry = await this.repository.findByOperationKey(candidate.operationKey);
      const { id, operationKey } = storedEntry.toSnapshot();

      this.logger.info({ id, operationKey }, 'Ledger record already appended');

      return;
    }

    const { id, operationKey } = appendedEntry.toSnapshot();

    this.logger.info({ id, operationKey }, 'Ledger record appended');
  }
}
