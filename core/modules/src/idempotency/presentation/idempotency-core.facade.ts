import { Injectable } from '@nestjs/common';

import type {
  IIdempotencyCorePort,
  IIdempotencyCorePurgeCommand,
  IIdempotencyCoreRunCommand,
  IIdempotencyCoreRunView,
} from '@acme-core/contracts/idempotency';

import { IdempotencyCorePurgeCase, IdempotencyCoreRunCase } from '../application';

@Injectable()
export class IdempotencyCoreFacade implements IIdempotencyCorePort {
  constructor(
    private readonly runCase: IdempotencyCoreRunCase,
    private readonly purgeCase: IdempotencyCorePurgeCase,
  ) {}

  public async run<TResponse extends object>(
    command: IIdempotencyCoreRunCommand,
    work: () => Promise<TResponse>,
  ): Promise<IIdempotencyCoreRunView<TResponse>> {
    return await this.runCase.execute(command, work);
  }

  public async purge(command: IIdempotencyCorePurgeCommand): Promise<void> {
    await this.purgeCase.execute(command);
  }
}
