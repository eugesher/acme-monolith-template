import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import { QUEUE_REGISTRY_PORT, type IQueueRegistryPort } from '../../outbound';
import { QueueAccessService } from '../services/queue-access.service';
import type { IQueueDeleteFailedJobCommand } from '../types';

@Injectable()
export class QueueDeleteFailedJobCase {
  constructor(
    private readonly accessService: QueueAccessService,
    @Inject(QUEUE_REGISTRY_PORT)
    private readonly registry: IQueueRegistryPort,
    @InjectPinoLogger(QueueDeleteFailedJobCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IQueueDeleteFailedJobCommand): Promise<void> {
    const { queueName, jobId, actorId } = command;

    await this.accessService.assertJobFailed({ queueName, jobId });
    const jobData = await this.registry.removeJob({ queueName, jobId });

    this.logger.warn({ queueName, jobId, actorId, data: jobData }, 'Failed job deleted');
  }
}
