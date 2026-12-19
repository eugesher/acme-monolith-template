import { ProductStockGetOneCase } from '../product-stock-get-one.case';
import type { IProductStockGetOneRepositoryPort } from '../../../outbound';

describe('ProductStockGetOneCase', () => {
  let repository: jest.Mocked<IProductStockGetOneRepositoryPort>;
  let getOneCase: ProductStockGetOneCase;

  beforeEach(() => {
    repository = { findOne: jest.fn(), sumOnHand: jest.fn() };
    repository.findOne.mockResolvedValue({ id: '12' });
    repository.sumOnHand.mockResolvedValue(15);
    getOneCase = new ProductStockGetOneCase(repository);
  });

  describe('execute', () => {
    it('answers the stock on hand of the product', async () => {
      const view = await getOneCase.execute({ productId: '12' });

      expect(repository.findOne).toHaveBeenCalledWith('12');
      expect(repository.sumOnHand).toHaveBeenCalledWith('12');
      expect(view).toEqual({ productId: '12', onHand: 15 });
    });

    it('refuses an unknown product with PRODUCT_STOCK_PRODUCT_NOT_FOUND', async () => {
      repository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ productId: '999' })).rejects.toThrow(
        expect.objectContaining({ code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND' }) as Error,
      );
      expect(repository.sumOnHand).not.toHaveBeenCalled();
    });
  });
});
