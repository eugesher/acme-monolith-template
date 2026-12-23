import { BodyFingerprintHelper } from '@acme-libs/toolkit';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import {
  IdempotencyCoreKeyInFlightException,
  IdempotencyCoreKeyReusedException,
  type IIdempotencyCoreRunCommand,
  type IIdempotencyCoreRunView,
} from '@acme-core/contracts/idempotency';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { ILoggerPort } from '@acme-libs/contracts/observability';

import { IdempotencyKeyAggregate, type IIdempotencyKeyCandidate } from '../../domain';
import type { IIdempotencyCoreRepositoryPort } from '../../outbound';

export class IdempotencyCoreRunCase {
  private static readonly SCOPES: Record<IIdempotencyCoreRunCommand['actorType'], string> = {
    [ActorTypeEnum.CUSTOMER]: 'customer',
    [ActorTypeEnum.STAFF_USER]: 'staff',
  };

  constructor(
    private readonly repository: IIdempotencyCoreRepositoryPort,
    private readonly transaction: ITransactionPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute<TResponse extends object>(
    command: IIdempotencyCoreRunCommand,
    work: () => Promise<TResponse>,
  ): Promise<IIdempotencyCoreRunView<TResponse>> {
    const { actorType, actorId, key, body } = command;
    const scope = `${IdempotencyCoreRunCase.SCOPES[actorType]}:${actorId}`;
    const requestFingerprint = BodyFingerprintHelper.compute(body);
    const candidate = IdempotencyKeyAggregate.initCandidate({ scope, key, requestFingerprint });
    const claim = await this.repository.insert(candidate);

    if (!claim) {
      const storedResponse = await this.replay<TResponse>(candidate);

      return { response: storedResponse, isReplayed: true };
    }

    try {
      const response = await this.transaction.run(() => this.complete(claim, work));

      return { response, isReplayed: false };
    } catch (error) {
      await this.repository.delete(claim);

      this.logger.info({ scope, idempotencyKey: key }, 'Idempotency claim released');

      throw error;
    }
  }

  private async complete<TResponse extends object>(
    claim: IdempotencyKeyAggregate,
    work: () => Promise<TResponse>,
  ): Promise<TResponse> {
    const response = await work();

    claim.complete(response);

    const completedKey = await this.repository.update(claim);

    if (!completedKey) {
      const { scope, key } = claim.toSnapshot();

      throw new Error(
        `Idempotency key ${key} of ${scope} is no longer claimed by this request: the work is rolled back`,
      );
    }

    return response;
  }

  private async replay<TResponse extends object>(
    candidate: IIdempotencyKeyCandidate,
  ): Promise<TResponse> {
    const { scope, key, requestFingerprint } = candidate;
    const existingKey = await this.repository.findByKey({ scope, key });

    if (existingKey && !existingKey.isSameRequest(requestFingerprint)) {
      this.logger.info(
        { scope, idempotencyKey: key },
        'Idempotency key reused with another body, the request is refused',
      );

      throw new IdempotencyCoreKeyReusedException();
    }

    if (!existingKey?.isCompleted) {
      this.logger.info(
        { scope, idempotencyKey: key },
        'Idempotency key is in flight, the request is refused',
      );

      throw new IdempotencyCoreKeyInFlightException();
    }

    return existingKey.response as TResponse;
  }
}
