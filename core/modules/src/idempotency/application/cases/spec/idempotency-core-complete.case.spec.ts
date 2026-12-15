import { IdempotencyCoreCompleteCase } from '../idempotency-core-complete.case';

describe('IdempotencyCoreCompleteCase', () => {
  describe('execute', () => {
    it('stores the response as JSON in the claim of this request', async () => {
      const complete = jest.fn().mockResolvedValue(true);
      const completeCase = new IdempotencyCoreCompleteCase({ complete });

      await completeCase.execute({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: { id: '12', sku: 'A-1' },
      });

      expect(complete).toHaveBeenCalledWith({
        claimId: '7',
        responseBody: '{"id":"12","sku":"A-1"}',
      });
    });

    it('rejects when the claim is no longer in flight, so the work rolls back', async () => {
      const complete = jest.fn().mockResolvedValue(false);
      const completeCase = new IdempotencyCoreCompleteCase({ complete });

      const execute = completeCase.execute({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: {},
      });

      await expect(execute).rejects.toThrow(
        'Idempotency key key-1 of customer:101 is no longer claimed by this request: the work is rolled back',
      );
    });

    it('lets a failed write reject', async () => {
      const complete = jest.fn().mockRejectedValue(new Error('connection lost'));
      const completeCase = new IdempotencyCoreCompleteCase({ complete });

      const execute = completeCase.execute({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: {},
      });

      await expect(execute).rejects.toThrow('connection lost');
    });
  });
});
