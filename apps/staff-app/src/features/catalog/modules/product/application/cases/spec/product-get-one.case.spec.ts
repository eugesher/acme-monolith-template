import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductGetOneCase } from '../product-get-one.case';
import type { IProductReadRepositoryPort, IProductView } from '../../../outbound';

describe('ProductGetOneCase', () => {
  let productView: IProductView;
  let readRepository: jest.Mocked<IProductReadRepositoryPort>;
  let getOneCase: ProductGetOneCase;

  beforeEach(() => {
    productView = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 3,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.findOne.mockResolvedValue(productView);
    getOneCase = new ProductGetOneCase(readRepository);
  });

  describe('execute', () => {
    it('answers the product', async () => {
      const view = await getOneCase.execute({ productId: '12' });

      expect(readRepository.findOne).toHaveBeenCalledWith('12');
      expect(view).toBe(productView);
    });

    it('refuses an unknown product with PRODUCT_NOT_FOUND', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getOneCase.execute({ productId: '999' })).rejects.toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
    });
  });
});
