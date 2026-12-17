import { IdempotencyCoreCompleteCase } from '../idempotency-core-complete.case';
import type { IIdempotencyCoreCompleteRepositoryPort } from '../../../outbound';

describe('IdempotencyCoreCompleteCase', () => {
  let repository: jest.Mocked<IIdempotencyCoreCompleteRepositoryPort>;
  let completeCase: IdempotencyCoreCompleteCase;

  beforeEach(() => {
    repository = { update: jest.fn() };
    repository.update.mockResolvedValue(true);
    completeCase = new IdempotencyCoreCompleteCase(repository);
  });

  describe('execute', () => {
    it('stores the response as JSON in the claim of this request', async () => {
      await completeCase.execute({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: { id: '12', sku: 'A-1' },
      });

      expect(repository.update).toHaveBeenCalledWith({
        claimId: '7',
        responseBody: '{"id":"12","sku":"A-1"}',
      });
    });

    it('rejects when the claim is no longer in flight, so the work rolls back', async () => {
      repository.update.mockResolvedValue(false);

      const completing = completeCase.execute({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: {},
      });

      await expect(completing).rejects.toThrow(
        'Idempotency key key-1 of customer:101 is no longer claimed by this request: the work is rolled back',
      );
    });

    it('lets a failed write reject', async () => {
      repository.update.mockRejectedValue(new Error('connection lost'));

      const completing = completeCase.execute({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: {},
      });

      await expect(completing).rejects.toThrow('connection lost');
    });
  });
});
