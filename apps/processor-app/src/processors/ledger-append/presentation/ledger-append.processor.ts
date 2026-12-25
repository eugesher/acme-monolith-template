import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';
import type { Job, JobsOptions } from 'bullmq';

import { CorrelationContextHelper } from '@acme-libs/observability';
import { JobFailureHelper } from '@acme-libs/toolkit';
import { LedgerAppendQueue } from '@acme-core/queues';
import type { ILedgerAppendQueuePayload } from '@acme-core/contracts/ledger';

import { LedgerAppendProcessCase } from '../application';

@Processor(LedgerAppendQueue.NAME)
export class LedgerAppendProcessor extends WorkerHost {
  constructor(
    private readonly processCase: LedgerAppendProcessCase,
    @InjectPinoLogger(LedgerAppendProcessor.name)
    private readonly logger: PinoLogger,
  ) {
    super();
  }

  public async process(job: Job<ILedgerAppendQueuePayload>): Promise<void> {
    const { data } = job;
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
    } = data;

    await CorrelationContextHelper.run(
      () =>
        this.processCase.execute({
          operationKey,
          subjectType,
          subjectId,
          action,
          actorType,
          actorId,
          payload,
          occurredAt,
        }),
      correlationId,
    );
  }

  @OnWorkerEvent('failed')
  public async onWorkerFailed(job: Job<ILedgerAppendQueuePayload>, error: Error): Promise<void> {
    const { data, attemptsMade, opts } = job;
    const { operationKey, correlationId } = data;
    const { attempts } = opts as Required<Pick<JobsOptions, 'attempts'>>;

    await CorrelationContextHelper.run(() => {
      JobFailureHelper.report({
        logger: this.logger,
        label: 'Ledger record',
        context: { operationKey },
        attempt: attemptsMade,
        attempts,
        error,
      });

      return Promise.resolve();
    }, correlationId);
  }
}
