import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { ProductStockPostSubtractProcessCase } from '../product-stock-post-subtract-process.case';
import type {
  IProductStockPostSubtractInventoryPort,
  IProductStockPostSubtractLifecyclePort,
  IProductStockPostSubtractProcessRepositoryPort,
  IProductStockPostSubtractTransactionPort,
} from '../../../outbound';
import type { IProductStockPostSubtractProcessCommand } from '../../types';

describe('ProductStockPostSubtractProcessCase', () => {
  let calls: string[];
  let command: IProductStockPostSubtractProcessCommand;
  let repository: jest.Mocked<IProductStockPostSubtractProcessRepositoryPort>;
  let inventory: jest.Mocked<IProductStockPostSubtractInventoryPort>;
  let lifecycle: jest.Mocked<IProductStockPostSubtractLifecyclePort>;
  let transaction: jest.Mocked<IProductStockPostSubtractTransactionPort>;
  let logger: PinoLoggerMock;
  let processCase: ProductStockPostSubtractProcessCase;

  beforeEach(() => {
    calls = [];
    command = {
      productIds: ['106', '107'],
      actorType: LedgerActorTypeEnum.CUSTOMER,
      actorId: '101',
    };
    repository = { findActiveMany: jest.fn() };
    repository.findActiveMany.mockImplementation((productIds) => {
      calls.push('findActiveMany');

      return Promise.resolve(productIds.map((id) => ({ id })));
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
    processCase = new ProductStockPostSubtractProcessCase(
      repository,
      inventory,
      lifecycle,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('archives every product in a transaction of its own, under the lock of its stock', async () => {
      await processCase.execute(command);

      expect(calls).toEqual([
        'findActiveMany',
        'begin',
        'lock 106',
        'archive 106',
        'commit',
        'begin',
        'lock 107',
        'archive 107',
        'commit',
      ]);
      expect(lifecycle.archive.mock.calls).toEqual([
        [{ productId: '106', actorType: 'customer', actorId: '101' }],
        [{ productId: '107', actorType: 'customer', actorId: '101' }],
      ]);
      expect(logger.info.mock.calls).toEqual([
        [{ productIds: ['106', '107'] }, 'Sold-out products archived'],
      ]);
    });

    it('keeps a product that still has stock', async () => {
      inventory.lock.mockResolvedValueOnce([{ productId: '106', quantity: 6 }]);

      await processCase.execute(command);

      expect(lifecycle.archive).toHaveBeenCalledTimes(1);
      expect(logger.info.mock.calls).toEqual([
        [{ productIds: ['107'] }, 'Sold-out products archived'],
      ]);
    });

    it('opens no transaction for a draft', async () => {
      repository.findActiveMany.mockResolvedValue([]);

      await processCase.execute(command);

      expect(repository.findActiveMany).toHaveBeenCalledWith(['106', '107']);
      expect(transaction.run).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();
    });

    it('leaves a product the core module did not archive out of the log', async () => {
      lifecycle.archive.mockResolvedValueOnce({ archived: false });

      await processCase.execute(command);

      expect(logger.info.mock.calls).toEqual([
        [{ productIds: ['107'] }, 'Sold-out products archived'],
      ]);
    });

    it('logs nothing when no product was archived', async () => {
      lifecycle.archive.mockResolvedValue({ archived: false });

      await processCase.execute(command);

      expect(logger.info).not.toHaveBeenCalled();
    });

    it('lets an error out, so the queue retries the job', async () => {
      lifecycle.archive.mockRejectedValue(new Error('deadlock'));

      await expect(processCase.execute(command)).rejects.toThrow('deadlock');
      expect(calls).not.toContain('commit');
    });
  });
});
