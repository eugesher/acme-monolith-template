import { ProductStockGetOneCase } from '../product-stock-get-one.case';
import type { IProductStockReadRepositoryPort } from '../../../outbound';

describe('ProductStockGetOneCase', () => {
  let readRepository: jest.Mocked<IProductStockReadRepositoryPort>;
  let getOneCase: ProductStockGetOneCase;

  beforeEach(() => {
    readRepository = { findOne: jest.fn() };
    readRepository.findOne.mockResolvedValue({ productId: '12', onHand: 15 });
    getOneCase = new ProductStockGetOneCase(readRepository);
  });

  describe('execute', () => {
    it('answers the stock on hand of the product', async () => {
      const view = await getOneCase.execute({ productId: '12' });

      expect(readRepository.findOne).toHaveBeenCalledWith('12');
      expect(view).toEqual({ productId: '12', onHand: 15 });
    });

    it('refuses an unknown product with PRODUCT_STOCK_PRODUCT_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ productId: '999' })).rejects.toMatchObject({
        code: 'PRODUCT_STOCK_PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
    });
  });
});
