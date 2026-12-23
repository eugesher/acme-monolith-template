import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { IProductStockCoreAddCommand } from '@acme-core/contracts/product-stock';

import { ProductStockAggregate } from '../../../domain';
import { ProductStockCoreAddCase } from '../product-stock-core-add.case';
import type {
  IProductStockCoreLedgerPort,
  IProductStockCoreRepositoryPort,
} from '../../../outbound';

describe('ProductStockCoreAddCase', () => {
  let calls: string[];
  let command: IProductStockCoreAddCommand;
  let repository: jest.Mocked<IProductStockCoreRepositoryPort>;
  let ledger: jest.Mocked<IProductStockCoreLedgerPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let logger: PinoLoggerMock;
  let addCase: ProductStockCoreAddCase;

  beforeEach(() => {
    calls = [];
    command = {
      productId: '12',
      quantity: 5,
      actorType: ActorTypeEnum.STAFF_USER,
      actorId: '2',
    };
    repository = { lockMany: jest.fn(), append: jest.fn() };
    repository.lockMany.mockImplementation(() => {
      calls.push('lockMany');

      return Promise.resolve([
        ProductStockAggregate.reconstitute({ productId: '12', sku: 'SKU-0001', onHand: 10 }),
      ]);
    });
    repository.append.mockImplementation(() => {
      calls.push('append');

      return Promise.resolve([{ id: '700', createdAt: '2026-01-05T08:00:00.000Z' }]);
    });
    ledger = { appendAdded: jest.fn() };
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    logger = makePinoLoggerMock();
    addCase = new ProductStockCoreAddCase(repository, ledger, transaction, logger);
  });

  describe('execute', () => {
    it('locks the stock, writes the movement and answers the new stock on hand in one transaction', async () => {
      const view = await addCase.execute(command);

      expect(view).toEqual({ productId: '12', onHand: 15 });
      expect(repository.lockMany).toHaveBeenCalledWith(['12']);
      expect(repository.append.mock.calls[0][0].map((stock) => stock.pendingChanges)).toEqual([
        [{ quantity: 5, orderProductId: null }],
      ]);
      expect(calls).toEqual(['begin', 'lockMany', 'append', 'commit']);
    });

    it('records the restock in the ledger after the commit and logs it', async () => {
      await addCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(ledger.appendAdded).not.toHaveBeenCalled();
      expect(logger.info).not.toHaveBeenCalled();

      await hook();

      expect(ledger.appendAdded).toHaveBeenCalledWith({
        movement: { id: '700', createdAt: '2026-01-05T08:00:00.000Z' },
        productId: '12',
        sku: 'SKU-0001',
        quantity: 5,
        actorType: 'staff-user',
        actorId: '2',
      });
      expect(logger.info).toHaveBeenCalledWith(
        { id: '700', productId: '12', quantity: 5 },
        'Product restocked',
      );
    });

    it('refuses an unknown product with PRODUCT_STOCK_PRODUCT_NOT_FOUND and writes nothing', async () => {
      repository.lockMany.mockResolvedValue([]);

      await expect(addCase.execute({ ...command, productId: '999' })).rejects.toMatchObject({
        code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
      expect(repository.append).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('lets a failed lock reject before it writes', async () => {
      repository.lockMany.mockRejectedValue(new Error('lock wait timeout'));

      await expect(addCase.execute(command)).rejects.toThrow('lock wait timeout');
      expect(repository.append).not.toHaveBeenCalled();
    });
  });
});
