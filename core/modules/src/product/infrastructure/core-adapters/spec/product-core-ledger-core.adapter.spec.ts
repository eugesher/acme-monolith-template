import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { ILedgerCorePort } from '@acme-core/contracts/ledger';

import { ProductCoreLedgerCoreAdapter } from '../product-core-ledger-core.adapter';

describe('ProductCoreLedgerCoreAdapter', () => {
  let ledger: jest.Mocked<ILedgerCorePort>;
  let adapter: ProductCoreLedgerCoreAdapter;

  beforeEach(() => {
    ledger = { enqueue: jest.fn() };
    ledger.enqueue.mockResolvedValue();
    adapter = new ProductCoreLedgerCoreAdapter(ledger);
  });

  describe('appendArchived', () => {
    it('enqueues the archive under the product and the version it produced', async () => {
      await adapter.appendArchived({
        subjectId: '12',
        version: 4,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
        occurredAt: '2026-01-05T08:00:00.000Z',
        payload: { sku: 'SKU-0001', previousStatus: ProductStatusEnum.ACTIVE },
      });

      expect(ledger.enqueue).toHaveBeenCalledTimes(1);
      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'product-archived:12:4',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-archived',
        actorType: 'staff-user',
        actorId: '2',
        payload: { sku: 'SKU-0001', previousStatus: 'active' },
        occurredAt: '2026-01-05T08:00:00.000Z',
      });
    });
  });
});
