import { Module, type ClassProvider } from '@nestjs/common';

import { ApplicationProviderHelper } from '@acme-libs/observability';
import { TRANSACTION_PORT } from '@acme-libs/contracts/local-storage';
import { LOGGER_PORT } from '@acme-libs/contracts/observability';
import { IDEMPOTENCY_CORE_PORT, type IIdempotencyCorePort } from '@acme-core/contracts/idempotency';

import { IdempotencyCorePurgeCase, IdempotencyCoreRunCase } from '../application';
import { IdempotencyCoreRepository } from '../infrastructure';
import { IDEMPOTENCY_CORE_REPOSITORY_PORT } from '../outbound';
import { IdempotencyCoreFacade } from '../presentation';

@Module({
  exports: [IDEMPOTENCY_CORE_PORT],
  providers: [
    {
      provide: IDEMPOTENCY_CORE_PORT,
      useClass: IdempotencyCoreFacade,
    } satisfies ClassProvider<IIdempotencyCorePort>,
    ApplicationProviderHelper.create(IdempotencyCorePurgeCase, [
      IDEMPOTENCY_CORE_REPOSITORY_PORT,
      LOGGER_PORT,
    ]),
    ApplicationProviderHelper.create(IdempotencyCoreRunCase, [
      IDEMPOTENCY_CORE_REPOSITORY_PORT,
      TRANSACTION_PORT,
      LOGGER_PORT,
    ]),
    IdempotencyCoreRepository.PROVIDER,
  ],
})
export class IdempotencyCoreModule {}
