import { PaginationHelper, type IPage } from '@acme-libs/toolkit';

import type { IQueueRegistryFailedJobView, IQueueRegistryPort } from '../../outbound';
import type { QueueLoadService } from '../services/queue-load.service';
import type { IQueueGetFailedJobsCommand } from '../types';

export class QueueGetFailedJobsCase {
  constructor(
    private readonly loadService: QueueLoadService,
    private readonly registry: IQueueRegistryPort,
  ) {}

  public async execute(
    command: IQueueGetFailedJobsCommand,
  ): Promise<IPage<IQueueRegistryFailedJobView>> {
    const { queueName } = command;

    this.loadService.assertExists({ queueName });

    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.registry.findFailedJobs({ queueName, offset, limit });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
