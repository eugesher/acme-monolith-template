import { Inject } from '@nestjs/common';

import { ORM_PORT, type IHostedRepository, type IOrmPort } from '@acme-libs/contracts/database';
import { IdempotencyKey } from '@acme-core/entities';

import { IdempotencyCorePersistenceBuilder } from '../builders/idempotency-core-persistence.builder';

export abstract class IdempotencyCorePersistenceHost {
  protected get idempotencyKeyRepository(): IHostedRepository<IdempotencyKey> {
    return this.orm.getRepository(IdempotencyKey);
  }

  constructor(
    @Inject(ORM_PORT)
    protected readonly orm: IOrmPort,
  ) {}

  protected createIdempotencyKeyBuilder(): IdempotencyCorePersistenceBuilder {
    return new IdempotencyCorePersistenceBuilder(
      this.idempotencyKeyRepository.createQueryBuilder(IdempotencyKey.name),
    );
  }
}
