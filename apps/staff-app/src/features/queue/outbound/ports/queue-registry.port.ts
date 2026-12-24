import type { Nullable, PortToken } from '@acme-libs/toolkit';

import type {
  IQueueRegistryFailedJobsView,
  IQueueRegistryFindFailedJobsCommand,
  IQueueRegistryJobCommand,
  IQueueRegistryJobCountsView,
} from '../types';

export interface IQueueRegistryPort {
  has(queueName: string): boolean;
  listJobCounts(): Promise<IQueueRegistryJobCountsView[]>;
  findFailedJobs(
    command: IQueueRegistryFindFailedJobsCommand,
  ): Promise<IQueueRegistryFailedJobsView>;
  findJobState(command: IQueueRegistryJobCommand): Promise<Nullable<string>>;
  retryJob(command: IQueueRegistryJobCommand): Promise<void>;
  removeJob(command: IQueueRegistryJobCommand): Promise<unknown>;
}

export const QUEUE_REGISTRY_PORT: PortToken<IQueueRegistryPort> = Symbol('QUEUE_REGISTRY_PORT');
