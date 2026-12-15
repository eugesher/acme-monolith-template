import { Inject, Injectable } from '@nestjs/common';
import { InjectPinoLogger, type PinoLogger } from 'nestjs-pino';

import type { IIdempotencyCoreReleaseCommand } from '@acme-core/contracts/idempotency';

import { IdempotencyCoreReleaseModel } from '../../domain';
import {
  IDEMPOTENCY_CORE_RELEASE_REPOSITORY_PORT,
  type IIdempotencyCoreReleaseRepositoryPort,
} from '../../outbound';

@Injectable()
export class IdempotencyCoreReleaseCase {
  constructor(
    @Inject(IDEMPOTENCY_CORE_RELEASE_REPOSITORY_PORT)
    private readonly repository: IIdempotencyCoreReleaseRepositoryPort,
    @InjectPinoLogger(IdempotencyCoreReleaseCase.name)
    private readonly logger: PinoLogger,
  ) {}

  public async execute(command: IIdempotencyCoreReleaseCommand): Promise<void> {
    const { scope, key, claimId } = command;

    await this.repository.deleteInFlight({ claimId });

    const keyLoggerPayload = IdempotencyCoreReleaseModel.toLoggerPayload({ scope, key });

    this.logger.info(keyLoggerPayload, 'Idempotency claim released');
  }
}
