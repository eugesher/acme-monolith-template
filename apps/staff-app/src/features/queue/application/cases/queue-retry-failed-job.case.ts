import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { QUEUE_REGISTRY_PORT, type IQueueRegistryPort } from '../../outbound';
import { QueueAccessService } from '../services/queue-access.service';
import type { IQueueRetryFailedJobCommand } from '../types';

@Injectable()
export class QueueRetryFailedJobCase {
  constructor(
    private readonly accessService: QueueAccessService,
    @Inject(QUEUE_REGISTRY_PORT)
    private readonly registry: IQueueRegistryPort,
    @InjectPinoLogger(QueueRetryFailedJobCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IQueueRetryFailedJobCommand): Promise<void> {
    const { queueName, jobId, actorId } = command;

    await this.accessService.assertJobFailed({ queueName, jobId });
    await this.registry.retryJob({ queueName, jobId });

    this.logger.info({ queueName, jobId, actorId }, 'Failed job returned to the queue');
  }
}
