import { Inject, Injectable } from '@nestjs/common';

import {
  QueueJobNotFailedException,
  QueueJobNotFoundException,
  QueueNotFoundException,
} from '../../domain';
import { QUEUE_REGISTRY_PORT, type IQueueRegistryPort } from '../../outbound';
import type { IQueueAccessAssertExistsCommand, IQueueAccessAssertJobFailedCommand } from '../types';

@Injectable()
export class QueueAccessService {
  private static readonly FAILED_STATE = 'failed';

  constructor(
    @Inject(QUEUE_REGISTRY_PORT)
    private readonly registry: IQueueRegistryPort,
  ) {}

  public assertExists(command: IQueueAccessAssertExistsCommand): void {
    const { queueName } = command;

    if (!this.registry.has(queueName)) {
      throw new QueueNotFoundException(queueName);
    }
  }

  public async assertJobFailed(command: IQueueAccessAssertJobFailedCommand): Promise<void> {
    const { queueName, jobId } = command;

    this.assertExists({ queueName });

    const state = await this.registry.findJobState({ queueName, jobId });

    if (!state) {
      throw new QueueJobNotFoundException(queueName, jobId);
    }

    if (state !== QueueAccessService.FAILED_STATE) {
      throw new QueueJobNotFailedException(queueName, jobId, state);
    }
  }
}
