import { IdempotencyStatusEnum } from '@acme-core/domain/idempotency';
import type { ILoggerPort } from '@acme-libs/contracts/observability';
import type { IIdempotencyCorePurgeCommand } from '@acme-core/contracts/idempotency';

import type { IIdempotencyCoreRepositoryPort } from '../../outbound';

export class IdempotencyCorePurgeCase {
  private static readonly MS_PER_MINUTE = 60_000;
  private static readonly MINUTES_PER_HOUR = 60;

  constructor(
    private readonly repository: IIdempotencyCoreRepositoryPort,
    private readonly logger: ILoggerPort,
  ) {}

  public async execute(command: IIdempotencyCorePurgeCommand): Promise<void> {
    const { ttlHours, inFlightTtlMinutes } = command;
    const now = Date.now();
    const cutoff = IdempotencyCorePurgeCase.minutesBefore(
      now,
      ttlHours * IdempotencyCorePurgeCase.MINUTES_PER_HOUR,
    );
    const inFlightCutoff = IdempotencyCorePurgeCase.minutesBefore(now, inFlightTtlMinutes);
    const removed = await this.repository.deleteExpired({ createdBefore: cutoff });
    const removedInFlight = await this.repository.deleteExpired({
      createdBefore: inFlightCutoff,
      status: IdempotencyStatusEnum.IN_FLIGHT,
    });

    this.logger.info(
      {
        cutoff: cutoff.toISOString(),
        removed,
        ttlHours,
        inFlightCutoff: inFlightCutoff.toISOString(),
        removedInFlight,
        inFlightTtlMinutes,
      },
      'Expired idempotency keys purged',
    );
  }

  private static minutesBefore(now: number, minutes: number): Date {
    return new Date(now - minutes * IdempotencyCorePurgeCase.MS_PER_MINUTE);
  }
}
