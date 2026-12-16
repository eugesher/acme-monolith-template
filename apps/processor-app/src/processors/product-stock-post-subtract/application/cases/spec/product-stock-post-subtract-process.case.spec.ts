import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';

import { ProductStockPostSubtractProcessCase } from '../product-stock-post-subtract-process.case';
import type {
  IProductStockPostSubtractArchivePort,
  IProductStockPostSubtractOnHandPort,
  IProductStockPostSubtractProcessRepositoryPort,
  IProductStockPostSubtractTransactionPort,
} from '../../../outbound';

describe('ProductStockPostSubtractProcessCase', () => {
  let calls: string[];
  let repository: jest.Mocked<IProductStockPostSubtractProcessRepositoryPort>;
  let onHand: jest.Mocked<IProductStockPostSubtractOnHandPort>;
  let archive: jest.Mocked<IProductStockPostSubtractArchivePort>;
  let transaction: jest.Mocked<IProductStockPostSubtractTransactionPort>;
  let logger: PinoLoggerMock;
  let processCase: ProductStockPostSubtractProcessCase;

  beforeEach(() => {
    calls = [];
    repository = { findActiveMany: jest.fn() };
    repository.findActiveMany.mockImplementation((productIds: string[]) => {
      calls.push('findActiveMany');

      const active = productIds.filter((productId) => productId !== '102');

      return Promise.resolve(active.map((id) => ({ id })));
    });
    onHand = { lock: jest.fn() };
    onHand.lock.mockImplementation(() => {
      calls.push('lock');

      return Promise.resolve([
        { productId: '100', quantity: 6 },
        { productId: '102', quantity: 0 },
        { productId: '106', quantity: 0 },
        { productId: '107', quantity: -1 },
      ]);
    });
    archive = { archive: jest.fn() };
    archive.archive.mockImplementation(() => {
      calls.push('archive');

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
      onHand,
      archive,
      transaction,
      logger,
    );
  });

  describe('execute', () => {
    it('locks the products and sums their stock before it reads their status', async () => {
      await processCase.execute({
        productIds: ['100', '102', '106', '107'],
        actorType: LedgerActorTypeEnum.CUSTOMER,
        actorId: '101',
      });

      expect(onHand.lock).toHaveBeenCalledWith({ productIds: ['100', '102', '106', '107'] });
      expect(repository.findActiveMany).toHaveBeenCalledWith(['102', '106', '107']);
      expect(calls).toEqual(['begin', 'lock', 'findActiveMany', 'archive', 'archive', 'commit']);
    });

    it('archives the published products that have no stock left and logs each one', async () => {
      await processCase.execute({
        productIds: ['100', '102', '106', '107'],
        actorType: LedgerActorTypeEnum.CUSTOMER,
        actorId: '101',
      });

      expect(archive.archive.mock.calls).toEqual([
        [{ productId: '106', actorType: 'customer', actorId: '101' }],
        [{ productId: '107', actorType: 'customer', actorId: '101' }],
      ]);
      expect(logger.info).toHaveBeenCalledWith(
        { productId: '106' },
        'Out-of-stock product archived',
      );
      expect(logger.info).toHaveBeenCalledWith(
        { productId: '107' },
        'Out-of-stock product archived',
      );
    });

    it('leaves a draft without stock as it is', async () => {
      onHand.lock.mockResolvedValue([{ productId: '102', quantity: 0 }]);

      await processCase.execute({
        productIds: ['102'],
        actorType: LedgerActorTypeEnum.CUSTOMER,
        actorId: '101',
      });

      expect(archive.archive).not.toHaveBeenCalled();
    });

    it('logs nothing for a product the core module did not archive', async () => {
      archive.archive.mockResolvedValue({ archived: false });

      await processCase.execute({
        productIds: ['106'],
        actorType: LedgerActorTypeEnum.CUSTOMER,
        actorId: '101',
      });

      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
