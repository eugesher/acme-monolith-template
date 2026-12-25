import { QueueJobNotFoundException, QueueJobPolicy, QueueNotFoundException } from '../../domain';
import type { IQueueRegistryPort } from '../../outbound';
import type { IQueueAccessAssertExistsCommand, IQueueAccessAssertJobFailedCommand } from '../types';

export class QueueAccessService {
  constructor(private readonly registry: IQueueRegistryPort) {}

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

    QueueJobPolicy.assertFailed(queueName, jobId, state);
  }
}
