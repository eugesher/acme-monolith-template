import { ProductStockAggregate } from '../../../domain';
import { ProductStockCoreLockIsInStockCase } from '../product-stock-core-lock-is-in-stock.case';
import type { IProductStockCoreRepositoryPort } from '../../../outbound';

describe('ProductStockCoreLockIsInStockCase', () => {
  let repository: jest.Mocked<IProductStockCoreRepositoryPort>;
  let lockIsInStockCase: ProductStockCoreLockIsInStockCase;

  beforeEach(() => {
    repository = { lockMany: jest.fn(), append: jest.fn() };
    lockIsInStockCase = new ProductStockCoreLockIsInStockCase(repository);
  });

  describe('execute', () => {
    it.each([
      [8, true],
      [0, false],
    ])('locks the product and with %d units on hand answers %s', async (onHand, expected) => {
      repository.lockMany.mockResolvedValue([
        ProductStockAggregate.reconstitute({ productId: '12', sku: 'SKU-0001', onHand }),
      ]);

      const isInStock = await lockIsInStockCase.execute({ productId: '12' });

      expect(repository.lockMany).toHaveBeenCalledWith(['12']);
      expect(isInStock).toBe(expected);
    });

    it('answers false for an unknown product', async () => {
      repository.lockMany.mockResolvedValue([]);

      await expect(lockIsInStockCase.execute({ productId: '999' })).resolves.toBe(false);
    });
  });
});
