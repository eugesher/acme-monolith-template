import type { ILoggerPort } from '@acme-libs/contracts/observability';

import type { IQueueRegistryPort } from '../../outbound';
import type { QueueAccessService } from '../services/queue-access.service';
import type { IQueueDeleteFailedJobCommand } from '../types';

export class QueueDeleteFailedJobCase {
  constructor(
    private readonly accessService: QueueAccessService,
    private readonly registry: IQueueRegistryPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IQueueDeleteFailedJobCommand): Promise<void> {
    const { queueName, jobId, actorId } = command;

    await this.accessService.assertJobFailed({ queueName, jobId });
    const jobData = await this.registry.removeJob({ queueName, jobId });

    this.logger.warn({ queueName, jobId, actorId, data: jobData }, 'Failed job deleted');
  }
}
