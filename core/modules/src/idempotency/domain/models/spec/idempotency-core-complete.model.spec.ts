import { IdempotencyCoreCompleteModel } from '../idempotency-core-complete.model';

describe('IdempotencyCoreCompleteModel', () => {
  describe('toUpdatePayload', () => {
    it('answers the claim with the response serialized for storage', () => {
      const completeUpdatePayload = IdempotencyCoreCompleteModel.toUpdatePayload({
        claimId: '7',
        response: { id: '12' },
      });

      expect(completeUpdatePayload).toEqual({
        claimId: '7',
        responseBody: '{"id":"12"}',
      });
    });
  });
});
