import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { IdempotencyCorePurgeCase } from '../idempotency-core-purge.case';
import type { IIdempotencyCoreRepositoryPort } from '../../../outbound';

describe('IdempotencyCorePurgeCase', () => {
  let repository: jest.Mocked<IIdempotencyCoreRepositoryPort>;
  let logger: PinoLoggerMock;
  let purgeCase: IdempotencyCorePurgeCase;

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-01-02T12:00:00.000Z') });
    repository = {
      findByKey: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteExpired: jest.fn(),
    };
    repository.deleteExpired.mockResolvedValueOnce(3).mockResolvedValueOnce(2);
    logger = makePinoLoggerMock();
    purgeCase = new IdempotencyCorePurgeCase(repository, logger);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('execute', () => {
    it('deletes the keys older than the TTL, then the in-flight keys older than their own TTL', async () => {
      await purgeCase.execute({ ttlHours: 24, inFlightTtlMinutes: 5 });

      expect(repository.deleteExpired.mock.calls).toEqual([
        [{ createdBefore: new Date('2026-01-01T12:00:00.000Z') }],
        [{ createdBefore: new Date('2026-01-02T11:55:00.000Z'), status: 'in_flight' }],
      ]);
    });

    it('logs both cutoffs, both counts and both TTLs', async () => {
      await purgeCase.execute({ ttlHours: 24, inFlightTtlMinutes: 5 });

      expect(logger.info.mock.calls).toEqual([
        [
          {
            cutoff: '2026-01-01T12:00:00.000Z',
            removed: 3,
            ttlHours: 24,
            inFlightCutoff: '2026-01-02T11:55:00.000Z',
            removedInFlight: 2,
            inFlightTtlMinutes: 5,
          },
          'Expired idempotency keys purged',
        ],
      ]);
    });

    it('passes a failing delete through and logs nothing', async () => {
      repository.deleteExpired.mockReset();
      repository.deleteExpired.mockRejectedValue(new Error('database is down'));

      await expect(purgeCase.execute({ ttlHours: 24, inFlightTtlMinutes: 5 })).rejects.toThrow(
        'database is down',
      );
      expect(repository.deleteExpired).toHaveBeenCalledTimes(1);
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
