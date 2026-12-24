import { Injectable, type ClassProvider } from '@nestjs/common';
import { LessThan } from 'typeorm';

import { MysqlErrorHelper } from '@acme-libs/database';
import { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';
import type { Nullable } from '@acme-libs/toolkit';

import { IdempotencyKeyAggregate, type IIdempotencyKeyCandidate } from '../../../domain';
import {
  IDEMPOTENCY_CORE_REPOSITORY_PORT,
  type IIdempotencyCoreDeleteExpiredQuery,
  type IIdempotencyCoreFindByKeyQuery,
  type IIdempotencyCoreRepositoryPort,
} from '../../../outbound';
import { IdempotencyCorePersistenceHost } from '../host/idempotency-core-persistence.host';

@Injectable()
export class IdempotencyCoreRepository
  extends IdempotencyCorePersistenceHost
  implements IIdempotencyCoreRepositoryPort
{
  public static readonly PROVIDER: ClassProvider<IIdempotencyCoreRepositoryPort> = {
    provide: IDEMPOTENCY_CORE_REPOSITORY_PORT,
    useClass: IdempotencyCoreRepository,
  };

  public async findByKey(
    query: IIdempotencyCoreFindByKeyQuery,
  ): Promise<Nullable<IdempotencyKeyAggregate>> {
    const keyRow = await this.createIdempotencyKeyBuilder().forKey(query).getOne();

    return (
      keyRow &&
      IdempotencyKeyAggregate.reconstitute({
        id: keyRow.id,
        scope: keyRow.scope,
        key: keyRow.idempotencyKey,
        requestFingerprint: keyRow.requestFingerprint,
        status: keyRow.status,
        responseBody: keyRow.responseBody,
      })
    );
  }

  public async insert(
    candidate: IIdempotencyKeyCandidate,
  ): Promise<Nullable<IdempotencyKeyAggregate>> {
    const { key: idempotencyKey, ...columns } = candidate;
    const claimId = await MysqlErrorHelper.catchDuplicateKey(() =>
      this.idempotencyKeyRepository.insertOne({ ...columns, idempotencyKey }),
    );

    return claimId === null
      ? null
      : IdempotencyKeyAggregate.reconstitute({ ...candidate, id: claimId });
  }

  public async update(claim: IdempotencyKeyAggregate): Promise<Nullable<IdempotencyKeyAggregate>> {
    const { id, status, responseBody } = claim.toSnapshot();
    const updateResult = await this.idempotencyKeyRepository.update(
      { id, status: IdempotencyStatusEnum.IN_FLIGHT },
      { status, responseBody },
    );

    return updateResult.affected === 1 ? claim : null;
  }

  public async delete(claim: IdempotencyKeyAggregate): Promise<void> {
    await this.idempotencyKeyRepository.delete({
      id: claim.id,
      status: IdempotencyStatusEnum.IN_FLIGHT,
    });
  }

  public async deleteExpired(query: IIdempotencyCoreDeleteExpiredQuery): Promise<number> {
    const { createdBefore, status } = query;
    const deleteResult = await this.idempotencyKeyRepository.delete({
      createdAt: LessThan(createdBefore),
      ...(status !== undefined && { status }),
    });

    return deleteResult.affected ?? 0;
  }
}
