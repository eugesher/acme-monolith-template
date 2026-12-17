import { LedgerActorTypeEnum } from '@acme-libs/kernel';
import { CorrelationContextHelper } from '@acme-libs/observability';
import { makePinoLoggerMock, type PinoLoggerMock } from '@acme-libs/testing';
import { ProductStockCoreMovementKindEnum } from '@acme-core/contracts/product-stock';

import { ProductStockCoreMoveCase } from '../product-stock-core-move.case';
import type {
  IProductStockCoreMoveRepositoryPort,
  IProductStockCorePostSubtractPort,
  IProductStockCoreTransactionPort,
} from '../../../outbound';

describe('ProductStockCoreMoveCase', () => {
  let repository: jest.Mocked<IProductStockCoreMoveRepositoryPort>;
  let postSubtract: jest.Mocked<IProductStockCorePostSubtractPort>;
  let transaction: jest.Mocked<IProductStockCoreTransactionPort>;
  let logger: PinoLoggerMock;
  let moveCase: ProductStockCoreMoveCase;

  beforeEach(() => {
    repository = { lockMany: jest.fn(), insertMany: jest.fn(), sumProductStocks: jest.fn() };
    repository.lockMany.mockResolvedValue([{ id: '100' }, { id: '103' }]);
    repository.insertMany.mockResolvedValue([
      { id: '700', createdAt: new Date('2026-01-05T08:00:00.000Z') },
      { id: '701', createdAt: new Date('2026-01-05T08:00:00.000Z') },
      { id: '702', createdAt: new Date('2026-01-05T08:00:00.000Z') },
    ]);
    repository.sumProductStocks.mockResolvedValue([
      { productId: '100', quantity: 6 },
      { productId: '103', quantity: 2 },
    ]);
    postSubtract = { enqueue: jest.fn() };
    postSubtract.enqueue.mockResolvedValue();
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => await work());
    logger = makePinoLoggerMock();
    moveCase = new ProductStockCoreMoveCase(repository, postSubtract, transaction, 2, 500, logger);
  });

  describe('execute', () => {
    it('locks the distinct products, adds as positive rows and answers the rows and the stock', async () => {
      const view = await moveCase.execute({
        kind: ProductStockCoreMovementKindEnum.ADD,
        movements: [
          { productId: '100', quantity: 5, orderProductId: null },
          { productId: '103', quantity: 2, orderProductId: null },
          { productId: '100', quantity: 1, orderProductId: null },
        ],
      });

      expect(repository.lockMany).toHaveBeenCalledWith(['100', '103']);
      expect(repository.insertMany).toHaveBeenCalledWith([
        { productId: '100', quantity: 5, orderProductId: null },
        { productId: '103', quantity: 2, orderProductId: null },
        { productId: '100', quantity: 1, orderProductId: null },
      ]);
      expect(repository.sumProductStocks).toHaveBeenCalledWith(['100', '103']);
      expect(view).toEqual({
        productStocks: [
          { id: '700', createdAt: '2026-01-05T08:00:00.000Z' },
          { id: '701', createdAt: '2026-01-05T08:00:00.000Z' },
          { id: '702', createdAt: '2026-01-05T08:00:00.000Z' },
        ],
        stock: [
          { productId: '100', quantity: 6 },
          { productId: '103', quantity: 2 },
        ],
      });
    });

    it('subtracts as negative rows', async () => {
      await moveCase.execute({
        kind: ProductStockCoreMovementKindEnum.SUBTRACT,
        actorType: LedgerActorTypeEnum.CUSTOMER,
        actorId: '101',
        movements: [
          { productId: '100', quantity: 1, orderProductId: '620' },
          { productId: '103', quantity: 1, orderProductId: '621' },
        ],
      });

      expect(repository.insertMany).toHaveBeenCalledWith([
        { productId: '100', quantity: -1, orderProductId: '620' },
        { productId: '103', quantity: -1, orderProductId: '621' },
      ]);
    });

    it('takes the locks before it writes and sums after the write', async () => {
      await moveCase.execute({
        kind: ProductStockCoreMovementKindEnum.ADD,
        movements: [{ productId: '100', quantity: 5, orderProductId: null }],
      });

      expect(repository.lockMany.mock.invocationCallOrder[0]).toBeLessThan(
        repository.insertMany.mock.invocationCallOrder[0],
      );
      expect(repository.insertMany.mock.invocationCallOrder[0]).toBeLessThan(
        repository.sumProductStocks.mock.invocationCallOrder[0],
      );
    });

    it('locks, writes and sums inside one transaction', async () => {
      const calls: string[] = [];

      transaction.run.mockImplementation(async (work) => {
        calls.push('begin');

        const result = await work();

        calls.push('commit');

        return result;
      });
      repository.lockMany.mockImplementation(() => {
        calls.push('lockMany');

        return Promise.resolve([{ id: '100' }]);
      });
      repository.insertMany.mockImplementation(() => {
        calls.push('insertMany');

        return Promise.resolve([{ id: '700', createdAt: new Date('2026-01-05T08:00:00.000Z') }]);
      });
      repository.sumProductStocks.mockImplementation(() => {
        calls.push('sumProductStocks');

        return Promise.resolve([{ productId: '100', quantity: 5 }]);
      });

      await moveCase.execute({
        kind: ProductStockCoreMovementKindEnum.ADD,
        movements: [{ productId: '100', quantity: 5, orderProductId: null }],
      });

      expect(transaction.run).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['begin', 'lockMany', 'insertMany', 'sumProductStocks', 'commit']);
    });

    it('lets a failed lock reject before it writes', async () => {
      repository.lockMany.mockRejectedValue(new Error('lock wait timeout'));

      const move = moveCase.execute({
        kind: ProductStockCoreMovementKindEnum.ADD,
        movements: [{ productId: '100', quantity: 5, orderProductId: null }],
      });

      await expect(move).rejects.toThrow('lock wait timeout');
      expect(repository.insertMany).not.toHaveBeenCalled();
    });

    it('announces the subtracted products after the commit, under the correlation id of the request', async () => {
      await CorrelationContextHelper.run(
        () =>
          moveCase.execute({
            kind: ProductStockCoreMovementKindEnum.SUBTRACT,
            actorType: LedgerActorTypeEnum.CUSTOMER,
            actorId: '101',
            movements: [
              { productId: '100', quantity: 1, orderProductId: '620' },
              { productId: '100', quantity: 1, orderProductId: '621' },
            ],
          }),
        'c0ffee00-0000-4000-8000-000000000001',
      );

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(postSubtract.enqueue).not.toHaveBeenCalled();

      await hook();

      expect(postSubtract.enqueue).toHaveBeenCalledWith({
        productIds: ['100'],
        actorType: 'customer',
        actorId: '101',
        correlationId: 'c0ffee00-0000-4000-8000-000000000001',
        timeoutMs: 500,
      });
    });

    it('retries a failed announcement and logs it for a replay once the budget is spent', async () => {
      postSubtract.enqueue.mockRejectedValue(new Error('redis is down'));

      await CorrelationContextHelper.run(
        () =>
          moveCase.execute({
            kind: ProductStockCoreMovementKindEnum.SUBTRACT,
            actorType: LedgerActorTypeEnum.CUSTOMER,
            actorId: '101',
            movements: [{ productId: '100', quantity: 1, orderProductId: '620' }],
          }),
        'c0ffee00-0000-4000-8000-000000000001',
      );

      const [hook] = transaction.afterCommit.mock.calls[0];

      await hook();

      expect(postSubtract.enqueue).toHaveBeenCalledTimes(2);
      expect(logger.error).toHaveBeenCalledWith(
        {
          err: new Error('redis is down'),
          correlationId: 'c0ffee00-0000-4000-8000-000000000001',
          products: [{ id: '100' }],
          actorType: 'customer',
          actorId: '101',
        },
        'Post-subtract enqueue failed permanently: the out-of-stock check of these products did not run, replay it',
      );
    });

    it('announces nothing for an addition', async () => {
      await moveCase.execute({
        kind: ProductStockCoreMovementKindEnum.ADD,
        movements: [{ productId: '100', quantity: 5, orderProductId: null }],
      });

      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });
  });
});
