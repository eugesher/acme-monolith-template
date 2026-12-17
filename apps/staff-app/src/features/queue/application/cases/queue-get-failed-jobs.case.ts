import { Inject, Injectable } from '@nestjs/common';

import { PaginationHelper } from '@acme-libs/toolkit';

import { QUEUE_REGISTRY_PORT, type IQueueRegistryPort } from '../../outbound';
import { QueueAccessService } from '../services/queue-access.service';
import type { IQueueGetFailedJobsCommand, IQueueGetFailedJobsView } from '../types';

@Injectable()
export class QueueGetFailedJobsCase {
  constructor(
    private readonly accessService: QueueAccessService,
    @Inject(QUEUE_REGISTRY_PORT)
    private readonly registry: IQueueRegistryPort,
  ) {}

  public async execute(command: IQueueGetFailedJobsCommand): Promise<IQueueGetFailedJobsView> {
    const { queueName } = command;

    this.accessService.assertExists({ queueName });

    const { limit, offset, page } = PaginationHelper.clampPageWindow({ query: command });
    const [data, total] = await this.registry.findFailedJobs({ queueName, offset, limit });

    return PaginationHelper.toPage({ data, page, limit, total });
  }
}
