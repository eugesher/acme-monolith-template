import { Injectable, type ClassProvider } from '@nestjs/common';

import { IdempotencyStatusEnum } from '@acme-libs/kernel';

import {
  IDEMPOTENCY_CORE_COMPLETE_REPOSITORY_PORT,
  type IIdempotencyCoreCompleteRepositoryPort,
  type IIdempotencyCoreCompleteUpdateQuery,
} from '../../../outbound';
import { IdempotencyCorePersistenceHost } from '../host/idempotency-core-persistence.host';

@Injectable()
export class IdempotencyCoreCompleteRepository
  extends IdempotencyCorePersistenceHost
  implements IIdempotencyCoreCompleteRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IIdempotencyCoreCompleteRepositoryPort> = {
    provide: IDEMPOTENCY_CORE_COMPLETE_REPOSITORY_PORT,
    useClass: IdempotencyCoreCompleteRepository,
  };

  public async update(query: IIdempotencyCoreCompleteUpdateQuery): Promise<boolean> {
    const { claimId, responseBody } = query;
    const updateResult = await this.idempotencyKeyRepository.update(
      { id: claimId, status: IdempotencyStatusEnum.IN_FLIGHT },
      { status: IdempotencyStatusEnum.COMPLETED, responseBody },
    );

    return updateResult.affected === 1;
  }
}
