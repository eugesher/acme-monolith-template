import { AccountStatusEnum } from '@acme-core/domain/account';
import type { ILedgerCorePort } from '@acme-core/contracts/ledger';

import { AuthLedgerCoreAdapter } from '../auth-ledger-core.adapter';

describe('AuthLedgerCoreAdapter', () => {
  let ledger: jest.Mocked<ILedgerCorePort>;
  let adapter: AuthLedgerCoreAdapter;

  beforeEach(() => {
    ledger = { enqueue: jest.fn() };
    ledger.enqueue.mockResolvedValue(undefined);
    adapter = new AuthLedgerCoreAdapter(ledger);
  });

  describe('appendRegistered', () => {
    it('enqueues the registration under its operation key', async () => {
      await adapter.appendRegistered({
        customer: {
          id: 'customer-1',
          email: 'ann@example.com',
          status: AccountStatusEnum.ACTIVE,
          createdAt: '2026-01-05T08:00:00.000Z',
        },
      });

      expect(ledger.enqueue).toHaveBeenCalledTimes(1);
      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'customer-registered:customer-1',
        subjectType: 'customer',
        subjectId: 'customer-1',
        action: 'customer-registered',
        actorType: 'customer',
        actorId: 'customer-1',
        payload: {},
        occurredAt: '2026-01-05T08:00:00.000Z',
      });
    });
  });
});
