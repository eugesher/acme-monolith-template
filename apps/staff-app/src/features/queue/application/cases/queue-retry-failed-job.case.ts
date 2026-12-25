import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { IQueueRegistryPort } from '../../outbound';
import type { QueueLoadService } from '../services/queue-load.service';
import type { IQueueRetryFailedJobCommand } from '../types';

export class QueueRetryFailedJobCase {
  constructor(
    private readonly loadService: QueueLoadService,
    private readonly registry: IQueueRegistryPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IQueueRetryFailedJobCommand): Promise<void> {
    const { queueName, jobId, actorId } = command;

    await this.loadService.assertJobFailed({ queueName, jobId });
    await this.registry.retryJob({ queueName, jobId });

    this.logger.info({ queueName, jobId, actorId }, 'Failed job returned to the queue');
  }
}
