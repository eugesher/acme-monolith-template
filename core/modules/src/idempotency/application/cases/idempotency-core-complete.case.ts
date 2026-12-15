import { Inject, Injectable } from '@nestjs/common';

import type { IIdempotencyCoreCompleteCommand } from '@acme-core/contracts/idempotency';

import { IdempotencyCoreCompleteModel } from '../../domain';
import {
  IDEMPOTENCY_CORE_COMPLETE_REPOSITORY_PORT,
  type IIdempotencyCoreCompleteRepositoryPort,
} from '../../outbound';

@Injectable()
export class IdempotencyCoreCompleteCase {
  constructor(
    @Inject(IDEMPOTENCY_CORE_COMPLETE_REPOSITORY_PORT)
    private readonly repository: IIdempotencyCoreCompleteRepositoryPort,
  ) {}

  public async execute(command: IIdempotencyCoreCompleteCommand): Promise<void> {
    const { scope, key, claimId, response } = command;
    const completeUpdatePayload = IdempotencyCoreCompleteModel.toUpdatePayload({
      claimId,
      response,
    });
    const isCompleted = await this.repository.complete(completeUpdatePayload);

    if (!isCompleted) {
      throw new Error(
        `Idempotency key ${key} of ${scope} is no longer claimed by this request: the work is rolled back`,
      );
    }
  }
}
