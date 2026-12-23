import { Injectable } from '@nestjs/common';

import type {
  IIdempotencyCorePort,
  IIdempotencyCoreRunCommand,
  IIdempotencyCoreRunView,
} from '@acme-core/contracts/idempotency';

import { IdempotencyCoreRunCase } from '../application';

@Injectable()
export class IdempotencyCoreFacade implements IIdempotencyCorePort {
  constructor(private readonly runCase: IdempotencyCoreRunCase) {}

  public async run<TResponse extends object>(
    command: IIdempotencyCoreRunCommand,
    work: () => Promise<TResponse>,
  ): Promise<IIdempotencyCoreRunView<TResponse>> {
    return await this.runCase.execute(command, work);
  }
}
