import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ILedgerCorePort } from '@acme-core/contracts/ledger';

import { ProductStockCoreLedgerCoreAdapter } from '../product-stock-core-ledger-core.adapter';

describe('ProductStockCoreLedgerCoreAdapter', () => {
  let ledger: jest.Mocked<ILedgerCorePort>;
  let adapter: ProductStockCoreLedgerCoreAdapter;

  beforeEach(() => {
    ledger = { enqueue: jest.fn() };
    adapter = new ProductStockCoreLedgerCoreAdapter(ledger);
  });

  describe('appendAdded', () => {
    it('enqueues the restock of the product under the id of its movement', async () => {
      await adapter.appendAdded({
        movement: { id: '700', createdAt: '2026-01-05T08:00:00.000Z' },
        productId: '12',
        sku: 'SKU-0001',
        quantity: 5,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'product-restocked:700',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-restocked',
        actorType: 'staff-user',
        actorId: '2',
        payload: { sku: 'SKU-0001', quantity: 5 },
        occurredAt: '2026-01-05T08:00:00.000Z',
      });
    });
  });
});
