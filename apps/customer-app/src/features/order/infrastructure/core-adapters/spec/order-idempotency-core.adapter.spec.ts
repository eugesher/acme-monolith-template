import {
  IdempotencyCoreClaimOutcomeEnum,
  type IIdempotencyCorePort,
  type IIdempotencyCoreRefusedView,
} from '@acme-core/contracts/idempotency';

import { OrderIdempotencyCoreAdapter } from '../order-idempotency-core.adapter';

describe('OrderIdempotencyCoreAdapter', () => {
  let idempotency: jest.Mocked<IIdempotencyCorePort>;
  let adapter: OrderIdempotencyCoreAdapter;

  beforeEach(() => {
    idempotency = { claim: jest.fn(), complete: jest.fn(), release: jest.fn() };
    adapter = new OrderIdempotencyCoreAdapter(idempotency);
  });

  describe('claim', () => {
    it('claims the key in the scope of the owner on the logical body and answers the claim id', async () => {
      idempotency.claim.mockResolvedValue({
        outcome: IdempotencyCoreClaimOutcomeEnum.CLAIMED,
        claimId: '7',
      });

      const outcome = await adapter.claim({
        customerId: '101',
        key: 'key-1',
        body: { productIds: ['100'] },
      });

      expect(outcome).toEqual({ outcome: 'claimed', claimId: '7' });
      expect(idempotency.claim).toHaveBeenCalledWith({
        scope: 'customer:101',
        key: 'key-1',
        body: { productIds: ['100'] },
      });
    });

    it.each<[IIdempotencyCoreRefusedView['outcome'], string]>([
      [IdempotencyCoreClaimOutcomeEnum.IN_FLIGHT, 'in-flight'],
      [IdempotencyCoreClaimOutcomeEnum.MISMATCH, 'mismatch'],
    ])('answers %s as %s without a stored response', async (core, outcome) => {
      idempotency.claim.mockResolvedValue({ outcome: core });

      const result = await adapter.claim({ customerId: '101', key: 'key-1', body: {} });

      expect(result).toEqual({ outcome });
    });

    it('answers a replay with the stored response', async () => {
      idempotency.claim.mockResolvedValue({
        outcome: IdempotencyCoreClaimOutcomeEnum.REPLAY,
        storedResponse: { id: '600', orderProducts: [] },
      });

      const result = await adapter.claim({ customerId: '101', key: 'key-1', body: {} });

      expect(result).toEqual({
        outcome: 'replay',
        storedResponse: { id: '600', orderProducts: [] },
      });
    });
  });

  describe('complete', () => {
    it('stores the response in the claim of the key in the scope of the owner', async () => {
      idempotency.complete.mockResolvedValue(undefined);

      await adapter.complete({
        customerId: '101',
        key: 'key-1',
        claimId: '7',
        response: { id: '600' },
      });

      expect(idempotency.complete).toHaveBeenCalledWith({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
        response: { id: '600' },
      });
    });

    it('lets a failed write reject', async () => {
      idempotency.complete.mockRejectedValue(new Error('connection lost'));

      const complete = adapter.complete({
        customerId: '101',
        key: 'key-1',
        claimId: '7',
        response: {},
      });

      await expect(complete).rejects.toThrow('connection lost');
    });
  });

  describe('release', () => {
    it('releases the claim of the key in the scope of the owner', async () => {
      idempotency.release.mockResolvedValue(undefined);

      await adapter.release({ customerId: '101', key: 'key-1', claimId: '7' });

      expect(idempotency.release).toHaveBeenCalledWith({
        scope: 'customer:101',
        key: 'key-1',
        claimId: '7',
      });
    });
  });
});
