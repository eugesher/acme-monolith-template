import { ActorTypeEnum } from '@acme-core/domain/actor';
import type { ITransactionPort } from '@acme-libs/contracts/local-storage';
import type { IProductStockCoreSubtractCommand } from '@acme-core/contracts/product-stock';

import { ProductStockAggregate } from '../../../domain';
import { ProductStockCoreSubtractCase } from '../product-stock-core-subtract.case';
import type {
  IProductStockCorePostSubtractPort,
  IProductStockCoreRepositoryPort,
} from '../../../outbound';

describe('ProductStockCoreSubtractCase', () => {
  let calls: string[];
  let command: IProductStockCoreSubtractCommand;
  let repository: jest.Mocked<IProductStockCoreRepositoryPort>;
  let postSubtract: jest.Mocked<IProductStockCorePostSubtractPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let subtractCase: ProductStockCoreSubtractCase;

  beforeEach(() => {
    calls = [];
    command = {
      lines: [
        { orderProductId: '620', productId: '103', quantity: 1 },
        { orderProductId: '621', productId: '100', quantity: 1 },
        { orderProductId: '622', productId: '103', quantity: 1 },
      ],
      actorType: ActorTypeEnum.CUSTOMER,
      actorId: '101',
    };
    repository = { lockMany: jest.fn(), append: jest.fn() };
    repository.lockMany.mockImplementation(() => {
      calls.push('lockMany');

      return Promise.resolve([
        ProductStockAggregate.reconstitute({ productId: '100', sku: 'SKU-0001', onHand: 8 }),
        ProductStockAggregate.reconstitute({ productId: '103', sku: 'SKU-0004', onHand: 2 }),
      ]);
    });
    repository.append.mockImplementation(() => {
      calls.push('append');

      return Promise.resolve([]);
    });
    postSubtract = { announce: jest.fn() };
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    subtractCase = new ProductStockCoreSubtractCase(repository, postSubtract, transaction);
  });

  describe('execute', () => {
    it('locks the distinct products and writes a movement per line in one transaction', async () => {
      await subtractCase.execute(command);

      expect(repository.lockMany).toHaveBeenCalledWith(['103', '100']);
      expect(
        repository.append.mock.calls[0][0].map(({ id, pendingChanges }) => ({
          id,
          pendingChanges,
        })),
      ).toEqual([
        { id: '100', pendingChanges: [{ quantity: -1, orderProductId: '621' }] },
        {
          id: '103',
          pendingChanges: [
            { quantity: -1, orderProductId: '620' },
            { quantity: -1, orderProductId: '622' },
          ],
        },
      ]);
      expect(calls).toEqual(['begin', 'lockMany', 'append', 'commit']);
    });

    it('announces the distinct products after the commit', async () => {
      await subtractCase.execute(command);

      const [hook] = transaction.afterCommit.mock.calls[0];

      expect(postSubtract.announce).not.toHaveBeenCalled();

      await hook();

      expect(postSubtract.announce).toHaveBeenCalledWith({
        productIds: ['103', '100'],
        actorType: 'customer',
        actorId: '101',
      });
    });

    it('refuses the first product short of stock in the order of the lines and writes nothing', async () => {
      const lines = ['620', '621', '622'].map((orderProductId) => ({
        orderProductId,
        productId: '103',
        quantity: 1,
      }));

      await expect(subtractCase.execute({ ...command, lines })).rejects.toMatchObject({
        code: 'PRODUCT_STOCK_INSUFFICIENT',
        details: { productId: '103', requested: 3, available: 2 },
      });
      expect(repository.append).not.toHaveBeenCalled();
      expect(transaction.afterCommit).not.toHaveBeenCalled();
    });

    it('refuses an unknown product with PRODUCT_STOCK_PRODUCT_NOT_FOUND and writes nothing', async () => {
      const lines = [{ orderProductId: '620', productId: '999', quantity: 1 }];

      await expect(subtractCase.execute({ ...command, lines })).rejects.toMatchObject({
        code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
      expect(repository.append).not.toHaveBeenCalled();
    });

    it('lets a failed lock reject before it writes', async () => {
      repository.lockMany.mockRejectedValue(new Error('lock wait timeout'));

      await expect(subtractCase.execute(command)).rejects.toThrow('lock wait timeout');
      expect(repository.append).not.toHaveBeenCalled();
    });
  });
});
