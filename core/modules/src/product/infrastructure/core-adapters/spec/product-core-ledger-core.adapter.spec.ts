import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductStatusEnum } from '@acme-core/domain/product';
import type { ILedgerCorePort } from '@acme-core/contracts/ledger';

import { ProductCoreLedgerCoreAdapter } from '../product-core-ledger-core.adapter';
import type { IProductCoreLedgerAppendCreatedCommand } from '../../../outbound';

describe('ProductCoreLedgerCoreAdapter', () => {
  let product: IProductCoreLedgerAppendCreatedCommand['product'];
  let ledger: jest.Mocked<ILedgerCorePort>;
  let adapter: ProductCoreLedgerCoreAdapter;

  beforeEach(() => {
    product = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 4,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-03T00:00:00.000Z',
    };
    ledger = { enqueue: jest.fn() };
    adapter = new ProductCoreLedgerCoreAdapter(ledger);
  });

  describe('appendCreated', () => {
    it('enqueues the creation under the id of the product', async () => {
      await adapter.appendCreated({
        product,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'product-created:12',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-created',
        actorType: 'staff-user',
        actorId: '2',
        payload: { sku: 'SKU-0001', name: 'Lamp' },
        occurredAt: '2026-01-01T00:00:00.000Z',
      });
    });
  });

  describe('appendPublished', () => {
    it('enqueues the publication under the id and the version of the product', async () => {
      await adapter.appendPublished({
        product,
        previousStatus: ProductStatusEnum.DRAFT,
        actorType: ActorTypeEnum.STAFF_USER,
        actorId: '2',
      });

      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'product-published:12:4',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-published',
        actorType: 'staff-user',
        actorId: '2',
        payload: { sku: 'SKU-0001', previousStatus: 'draft' },
        occurredAt: '2026-01-03T00:00:00.000Z',
      });
    });
  });

  describe('appendArchived', () => {
    it('enqueues the archive under the id and the version of the product, without an actor id for the system', async () => {
      await adapter.appendArchived({
        product,
        previousStatus: ProductStatusEnum.ACTIVE,
        actorType: ActorTypeEnum.SYSTEM,
        actorId: null,
      });

      expect(ledger.enqueue).toHaveBeenCalledWith({
        operationKey: 'product-archived:12:4',
        subjectType: 'product',
        subjectId: '12',
        action: 'product-archived',
        actorType: 'system',
        actorId: null,
        payload: { sku: 'SKU-0001', previousStatus: 'active' },
        occurredAt: '2026-01-03T00:00:00.000Z',
      });
    });
  });
});
