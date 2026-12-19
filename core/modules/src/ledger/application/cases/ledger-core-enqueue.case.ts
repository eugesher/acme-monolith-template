import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { ReplayRetryHelper } from '@acme-libs/toolkit';
import type { ILedgerCoreEnqueueCommand } from '@acme-core/contracts/ledger';

import {
  LEDGER_CORE_APPEND_PORT,
  LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN,
  LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN,
  type ILedgerCoreAppendEnqueueCommand,
  type ILedgerCoreAppendPort,
} from '../../outbound';

@Injectable()
export class LedgerCoreEnqueueCase {
  constructor(
    @Inject(LEDGER_CORE_APPEND_PORT)
    private readonly append: ILedgerCoreAppendPort,
    @Inject(LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN)
    private readonly enqueueRetryAttempts: number,
    @Inject(LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN)
    private readonly enqueueTimeoutMs: number,
    @InjectPinoLogger(LedgerCoreEnqueueCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: ILedgerCoreEnqueueCommand): Promise<void> {
    const { operationKey, subjectType, subjectId, actorType, actorId } = command;
    const correlationId = CorrelationContextHelper.current(LedgerCoreEnqueueCase.name);
    const ledgerRecord = { ...command, correlationId, timeoutMs: this.enqueueTimeoutMs };
    const context = { subjectType, subjectId, actorType, actorId, operationKey };

    await ReplayRetryHelper.run(() => this.enqueueOne(ledgerRecord), {
      maxAttempts: this.enqueueRetryAttempts,
      logger: this.logger,
      correlationId,
      label: 'Ledger enqueue',
      context,
      replayMessage:
        'Ledger enqueue failed permanently: the record may be absent from the queue and the ledger, replay this record',
    });
  }

  private async enqueueOne(command: ILedgerCoreAppendEnqueueCommand): Promise<void> {
    const { operationKey, subjectType, subjectId } = command;

    await this.append.enqueue(command);

    this.logger.info({ subjectType, subjectId, operationKey }, 'Ledger record enqueued');
  }
}
