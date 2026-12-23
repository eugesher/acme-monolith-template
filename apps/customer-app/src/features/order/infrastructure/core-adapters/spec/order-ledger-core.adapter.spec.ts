import type { ILedgerCorePort } from '@acme-core/contracts/ledger';

import { OrderLedgerCoreAdapter } from '../order-ledger-core.adapter';

describe('OrderLedgerCoreAdapter', () => {
  let ledger: jest.Mocked<ILedgerCorePort>;
  let adapter: OrderLedgerCoreAdapter;

  beforeEach(() => {
    ledger = { enqueue: jest.fn() };
    ledger.enqueue.mockResolvedValue(undefined);
    adapter = new OrderLedgerCoreAdapter(ledger);
  });

  describe('appendPlaced', () => {
    it('enqueues the placed order under its operation key with the payload of the order', async () => {
      await adapter.appendPlaced({
        order: {
          id: '610',
          customerId: 'customer-1',
          createdAt: '2026-01-05T08:00:00.000Z',
          lines: [
            { id: '620', productId: '100', quantity: 1 },
            { id: '621', productId: '100', quantity: 1 },
          ],
        },
      });

      expect(ledger.enqueue).toHaveBeenCalledTimes(1);
      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'order-placed:610',
        subjectType: 'order',
        subjectId: '610',
        action: 'order-placed',
        actorType: 'customer',
        actorId: 'customer-1',
        payload: {
          customerId: 'customer-1',
          orderProducts: [
            { id: '620', product: { id: '100' } },
            { id: '621', product: { id: '100' } },
          ],
        },
        occurredAt: '2026-01-05T08:00:00.000Z',
      });
    });
  });
});
