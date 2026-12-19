import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { ProductSoldOutArchiveProcessCase } from '../product-sold-out-archive-process.case';
import type {
  IProductSoldOutArchiveInventoryPort,
  IProductSoldOutArchiveLifecyclePort,
  IProductSoldOutArchiveProcessRepositoryPort,
  IProductSoldOutArchiveTransactionPort,
} from '../../../outbound';

describe('ProductSoldOutArchiveProcessCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IProductSoldOutArchiveProcessRepositoryPort>;
  let inventory: jest.Mocked<IProductSoldOutArchiveInventoryPort>;
  let lifecycle: jest.Mocked<IProductSoldOutArchiveLifecyclePort>;
  let transaction: jest.Mocked<IProductSoldOutArchiveTransactionPort>;
  let logger: PinoLoggerMock;
  let processCase: ProductSoldOutArchiveProcessCase;

  beforeEach(() => {
    calls = [];
    repository = { findActiveSoldOutMany: jest.fn() };
    repository.findActiveSoldOutMany.mockImplementation(() => {
      calls.push('findActiveSoldOutMany');

      return Promise.resolve([{ id: '106' }, { id: '107' }]);
    });
    inventory = { lock: jest.fn() };
    inventory.lock.mockImplementation(({ productIds }) => {
      calls.push(`lock ${productIds.join()}`);

      return Promise.resolve(productIds.map((productId) => ({ productId, quantity: 0 })));
    });
    lifecycle = { archive: jest.fn() };
    lifecycle.archive.mockImplementation(({ productId }) => {
      calls.push(`archive ${productId}`);

      return Promise.resolve({ archived: true });
    });
    transaction = { run: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    processCase = new ProductSoldOutArchiveProcessCase(
      repository,
      inventory,
      lifecycle,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('archives every product in a transaction of its own, under the lock of its stock', async () => {
      await processCase.execute();

      expect(calls).toEqual([
        'findActiveSoldOutMany',
        'begin',
        'lock 106',
        'archive 106',
        'commit',
        'begin',
        'lock 107',
        'archive 107',
        'commit',
      ]);
      expect(logger.info.mock.calls).toEqual([
        [{ productIds: ['106', '107'] }, 'Sold-out products archived'],
      ]);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('keeps a product restocked between the search and the lock', async () => {
      inventory.lock.mockResolvedValueOnce([{ productId: '106', quantity: 5 }]);

      await processCase.execute();

      expect(lifecycle.archive.mock.calls).toEqual([[{ productId: '107' }]]);
      expect(logger.info.mock.calls).toEqual([
        [{ productIds: ['107'] }, 'Sold-out products archived'],
      ]);
    });

    it('leaves a product the core module did not archive out of the log', async () => {
      lifecycle.archive.mockResolvedValueOnce({ archived: false });

      await processCase.execute();

      expect(logger.info.mock.calls).toEqual([
        [{ productIds: ['107'] }, 'Sold-out products archived'],
      ]);
    });

    it('logs nothing when no product was archived', async () => {
      lifecycle.archive.mockResolvedValue({ archived: false });

      await processCase.execute();

      expect(logger.info).not.toHaveBeenCalled();
    });

    it('opens no transaction when nothing is sold out', async () => {
      repository.findActiveSoldOutMany.mockResolvedValue([]);

      await processCase.execute();

      expect(transaction.run).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('logs a failed run as a warning instead of throwing', async () => {
      const error = new Error('database is down');

      repository.findActiveSoldOutMany.mockRejectedValue(error);

      await processCase.execute();

      expect(logger.warn.mock.calls).toEqual([
        [{ err: error }, 'Sold-out archive failed, the next tick retries'],
      ]);
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
