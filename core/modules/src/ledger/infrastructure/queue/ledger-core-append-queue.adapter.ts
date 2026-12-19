import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, type ClassProvider } from '@nestjs/common';
import type { Queue } from 'bullmq';

import { DeadlineHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import {
  LEDGER_CORE_APPEND_PORT,
  type ILedgerCoreAppendEnqueueCommand,
  type ILedgerCoreAppendPort,
} from '../../outbound';

@Injectable()
export class LedgerCoreAppendQueueAdapter implements ILedgerCoreAppendPort {
  public static readonly PROVIDER: ClassProvider<ILedgerCoreAppendPort> = {
    provide: LEDGER_CORE_APPEND_PORT,
    useClass: LedgerCoreAppendQueueAdapter,
  };

  constructor(
    @InjectQueue(LedgerAppendQueue.NAME)
    private readonly queue: Queue<ILedgerAppendQueuePayload>,
  ) {}

  public async enqueue(command: ILedgerCoreAppendEnqueueCommand): Promise<void> {
    const {
      operationKey,
      subjectType,
      subjectId,
      action,
      actorType,
      actorId,
      payload,
      occurredAt,
      correlationId,
      timeoutMs,
    } = command;

    await DeadlineHelper.race(
      () =>
        this.queue.add(
          LedgerAppendQueue.NAME,
          {
            operationKey,
            subjectType,
            subjectId,
            action,
            actorType,
            actorId,
            payload,
            occurredAt,
            correlationId,
          },
          { deduplication: { id: operationKey } },
        ),
      { timeoutMs, message: `Enqueue timed out after ${timeoutMs} ms` },
    );
  }
}
