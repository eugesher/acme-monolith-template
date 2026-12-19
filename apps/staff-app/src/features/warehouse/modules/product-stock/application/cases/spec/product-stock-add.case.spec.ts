import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import {
  ProductStockIdempotencyOutcomeEnum,
  type IProductStockAddRepositoryPort,
  type IProductStockIdempotencyInFlightView,
  type IProductStockIdempotencyMismatchView,
  type IProductStockIdempotencyPort,
  type IProductStockInventoryPort,
  type IProductStockLedgerPort,
  type IProductStockTransactionPort,
} from '../../../outbound';
import { ProductStockAddCase } from '../product-stock-add.case';

describe('ProductStockAddCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IProductStockAddRepositoryPort>;
  let idempotency: jest.Mocked<IProductStockIdempotencyPort>;
  let inventory: jest.Mocked<IProductStockInventoryPort>;
  let ledger: jest.Mocked<IProductStockLedgerPort>;
  let transaction: jest.Mocked<IProductStockTransactionPort>;
  let logger: PinoLoggerMock;
  let addCase: ProductStockAddCase;

  beforeEach(() => {
    calls = [];
    repository = { findOne: jest.fn() };
    repository.findOne.mockImplementation(() => {
      calls.push('findOne');

      return Promise.resolve({ id: '12', sku: 'SKU-0001' });
    });
    idempotency = { claim: jest.fn(), complete: jest.fn(), release: jest.fn() };
    idempotency.claim.mockImplementation(() => {
      calls.push('claim');

      return Promise.resolve({ outcome: ProductStockIdempotencyOutcomeEnum.CLAIMED, claimId: '7' });
    });
    idempotency.complete.mockImplementation(() => {
      calls.push('complete');

      return Promise.resolve();
    });
    idempotency.release.mockImplementation(() => {
      calls.push('release');

      return Promise.resolve();
    });
    inventory = { lock: jest.fn(), add: jest.fn() };
    inventory.lock.mockImplementation(() => {
      calls.push('lock');

      return Promise.resolve();
    });
    inventory.add.mockImplementation(() => {
      calls.push('add');

      return Promise.resolve({
        productStockId: '700',
        createdAt: '2026-01-05T08:00:00.000Z',
        onHand: 15,
      });
    });
    ledger = { appendAdded: jest.fn() };
    ledger.appendAdded.mockImplementation(() => {
      calls.push('appendAdded');

      return Promise.resolve();
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    addCase = new ProductStockAddCase(
      repository,
      idempotency,
      inventory,
      ledger,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('claims the key, locks the product, writes the movement and completes the key in one transaction', async () => {
      const view = await addCase.execute({
        productId: '12',
        quantity: 5,
        actorId: 'staff-1',
        idempotencyKey: 'key-1',
      });

      expect(idempotency.claim).toHaveBeenCalledWith({
        actorId: 'staff-1',
        key: 'key-1',
        body: { productId: '12', quantity: 5 },
      });
      expect(inventory.lock).toHaveBeenCalledWith({ productId: '12' });
      expect(repository.findOne).toHaveBeenCalledWith('12');
      expect(inventory.add).toHaveBeenCalledWith({ productId: '12', quantity: 5 });
      expect(view).toEqual({ productId: '12', onHand: 15 });
      expect(idempotency.complete).toHaveBeenCalledWith({
        actorId: 'staff-1',
        key: 'key-1',
        claimId: '7',
        response: view,
      });
      expect(calls).toEqual([
        'claim',
        'begin',
        'lock',
        'findOne',
        'add',
        'complete',
        'commit',
        'appendAdded',
      ]);
    });

    it('records the restock under the stock row in the ledger after the commit and logs it', async () => {
      await addCase.execute({
        productId: '12',
        quantity: 5,
        actorId: 'staff-1',
        idempotencyKey: 'key-1',
      });

      expect(ledger.appendAdded).toHaveBeenCalledWith({
        productStockId: '700',
        subjectId: '12',
        actorId: 'staff-1',
        occurredAt: '2026-01-05T08:00:00.000Z',
        payload: { sku: 'SKU-0001', quantity: 5 },
      });
      expect(calls.slice(calls.indexOf('commit'))).toEqual(['commit', 'appendAdded']);
      expect(logger.info).toHaveBeenCalledWith(
        { id: '700', productId: '12', quantity: 5 },
        'Product restocked',
      );
    });

    it('answers a replay with the stored response and does nothing else', async () => {
      idempotency.claim.mockResolvedValue({
        outcome: ProductStockIdempotencyOutcomeEnum.REPLAY,
        storedResponse: { productId: '12', onHand: 10 },
      });

      const view = await addCase.execute({
        productId: '12',
        quantity: 5,
        actorId: 'staff-1',
        idempotencyKey: 'key-1',
      });

      expect(view).toEqual({ productId: '12', onHand: 10 });
      expect(inventory.lock).not.toHaveBeenCalled();
      expect(ledger.appendAdded).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        { idempotencyKey: 'key-1' },
        'Product restock replayed from the idempotency store',
      );
    });

    it.each<
      [
        (IProductStockIdempotencyInFlightView | IProductStockIdempotencyMismatchView)['outcome'],
        string,
        string,
      ]
    >([
      [
        ProductStockIdempotencyOutcomeEnum.IN_FLIGHT,
        'IDEMPOTENCY_KEY_IN_FLIGHT',
        'The request under this Idempotency-Key is still being processed, retry shortly',
      ],
      [
        ProductStockIdempotencyOutcomeEnum.MISMATCH,
        'IDEMPOTENCY_KEY_REUSED',
        'The Idempotency-Key was already used with a different request body',
      ],
    ])('refuses an %s key with %s and keeps the key', async (outcome, code, message) => {
      idempotency.claim.mockResolvedValue({ outcome });

      await expect(
        addCase.execute({
          productId: '12',
          quantity: 5,
          actorId: 'staff-1',
          idempotencyKey: 'key-1',
        }),
      ).rejects.toMatchObject({ code, message });
      expect(inventory.lock).not.toHaveBeenCalled();
      expect(idempotency.release).not.toHaveBeenCalled();
    });

    it('refuses an unknown product with PRODUCT_STOCK_PRODUCT_NOT_FOUND and releases the key', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(
        addCase.execute({
          productId: '999',
          quantity: 5,
          actorId: 'staff-1',
          idempotencyKey: 'key-1',
        }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
      expect(inventory.add).not.toHaveBeenCalled();
      expect(idempotency.release).toHaveBeenCalledWith({
        actorId: 'staff-1',
        key: 'key-1',
        claimId: '7',
      });
    });

    it('releases the key when the transaction fails and rethrows', async () => {
      idempotency.complete.mockRejectedValue(new Error('lock wait timeout'));

      await expect(
        addCase.execute({
          productId: '12',
          quantity: 5,
          actorId: 'staff-1',
          idempotencyKey: 'key-1',
        }),
      ).rejects.toThrow('lock wait timeout');
      expect(idempotency.release).toHaveBeenCalledWith({
        actorId: 'staff-1',
        key: 'key-1',
        claimId: '7',
      });
      expect(ledger.appendAdded).not.toHaveBeenCalled();
    });

    it('keeps the completed key when the ledger fails after the commit and rethrows', async () => {
      ledger.appendAdded.mockRejectedValue(new Error('ledger down'));

      await expect(
        addCase.execute({
          productId: '12',
          quantity: 5,
          actorId: 'staff-1',
          idempotencyKey: 'key-1',
        }),
      ).rejects.toThrow('ledger down');
      expect(idempotency.complete).toHaveBeenCalledTimes(1);
      expect(idempotency.release).not.toHaveBeenCalled();
    });
  });
});
