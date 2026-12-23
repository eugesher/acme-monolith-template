import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable, type ClassProvider } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Queue } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { DeadlineHelper, ReplayRetryHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue } from '@acme-core/queues';
import {
  LEDGER_CORE_PORT,
  type ILedgerAppendQueuePayload,
  type ILedgerCoreEnqueueCommand,
  type ILedgerCorePort,
} from '@acme-core/contracts/ledger';

import { LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN } from '../config/tokens/ledger-core-enqueue-retry-attempts.token';
import { LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN } from '../config/tokens/ledger-core-redis-command-timeout-ms.token';

@Injectable()
export class LedgerCoreQueueAdapter implements ILedgerCorePort {
  public static readonly PROVIDER: ClassProvider<ILedgerCorePort> = {
    provide: LEDGER_CORE_PORT,
    useClass: LedgerCoreQueueAdapter,
  };

  constructor(
    @InjectQueue(LedgerAppendQueue.NAME)
    private readonly queue: Queue<ILedgerAppendQueuePayload>,
    @Inject(LEDGER_CORE_ENQUEUE_RETRY_ATTEMPTS_TOKEN)
    private readonly enqueueRetryAttempts: number,
    @Inject(LEDGER_CORE_REDIS_COMMAND_TIMEOUT_MS_TOKEN)
    private readonly enqueueTimeoutMs: number,
    @InjectPinoLogger(LedgerCoreQueueAdapter.name)
    private readonly logger: PinoLogger,
  ) {}

  public async enqueue(command: ILedgerCoreEnqueueCommand): Promise<void> {
    const {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      occurredAt,
    } = command;
    const correlationId = CorrelationContextHelper.current(LedgerCoreQueueAdapter.name);
    const ledgerRecord = {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      occurredAt,
      correlationId,
    };

    await ReplayRetryHelper.run(() => this.add(ledgerRecord), {
      maxAttempts: this.enqueueRetryAttempts,
      logger: this.logger,
      correlationId,
      label: 'Ledger enqueue',
      context: { subjectType, subjectId, actorType, actorId, operationKey },
      replayMessage:
        'Ledger enqueue failed permanently: the record may be absent from the queue and the ledger, replay this record',
    });
  }

  private async add(ledgerRecord: ILedgerAppendQueuePayload): Promise<void> {
    const { operationKey, subjectType, subjectId } = ledgerRecord;

    await DeadlineHelper.race(
      () =>
        this.queue.add(LedgerAppendQueue.NAME, ledgerRecord, {
          deduplication: { id: operationKey },
        }),
      {
        timeoutMs: this.enqueueTimeoutMs,
        message: `Enqueue timed out after ${this.enqueueTimeoutMs} ms`,
      },
    );

    this.logger.info({ subjectType, subjectId, operationKey }, 'Ledger record enqueued');
  }
}
