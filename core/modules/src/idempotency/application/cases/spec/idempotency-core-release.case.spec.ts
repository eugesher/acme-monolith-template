import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { IdempotencyCoreReleaseCase } from '../idempotency-core-release.case';
import type { IIdempotencyCoreReleaseRepositoryPort } from '../../../outbound';

describe('IdempotencyCoreReleaseCase', () => {
  let repository: jest.Mocked<IIdempotencyCoreReleaseRepositoryPort>;
  let logger: PinoLoggerMock;
  let releaseCase: IdempotencyCoreReleaseCase;

  beforeEach(() => {
    repository = { deleteInFlight: jest.fn() };
    repository.deleteInFlight.mockResolvedValue();
    logger = makePinoLoggerMock();
    releaseCase = new IdempotencyCoreReleaseCase(repository, logger);
  });

  describe('execute', () => {
    it('deletes the claim of this request while it is still in flight and logs the release', async () => {
      await releaseCase.execute({ scope: 'customer:101', key: 'key-1', claimId: '7' });

      expect(repository.deleteInFlight).toHaveBeenCalledWith({ claimId: '7' });
      expect(logger.info).toHaveBeenCalledWith(
        { scope: 'customer:101', idempotencyKey: 'key-1' },
        'Idempotency claim released',
      );
    });

    it('lets a failed delete reject without logging a release', async () => {
      repository.deleteInFlight.mockRejectedValue(new Error('connection lost'));

      const releasing = releaseCase.execute({ scope: 'customer:101', key: 'key-1', claimId: '7' });

      await expect(releasing).rejects.toThrow('connection lost');
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
