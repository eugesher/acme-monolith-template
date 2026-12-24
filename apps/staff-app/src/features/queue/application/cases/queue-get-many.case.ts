import type { IQueueRegistryPort } from '../../outbound';
import type { IQueueGetManyView } from '../types';

export class QueueGetManyCase {
  constructor(private readonly registry: IQueueRegistryPort) {}

  public async execute(): Promise<IQueueGetManyView> {
    const data = await this.registry.listJobCounts();

    return { data };
  }
}
