import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { IQueueRegistryPort } from '../../outbound';
import type { QueueLoadService } from '../services/queue-load.service';
import type { IQueueDeleteFailedJobCommand } from '../types';

export class QueueDeleteFailedJobCase {
  constructor(
    private readonly loadService: QueueLoadService,
    private readonly registry: IQueueRegistryPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IQueueDeleteFailedJobCommand): Promise<void> {
    const { queueName, jobId, actorId } = command;

    await this.loadService.assertJobFailed({ queueName, jobId });
    const jobData = await this.registry.removeJob({ queueName, jobId });

    this.logger.warn({ queueName, jobId, actorId, data: jobData }, 'Failed job deleted');
  }
}
