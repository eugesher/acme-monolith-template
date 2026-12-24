import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductGetTagsCase } from '../product-get-tags.case';
import type { IProductReadRepositoryPort, IProductTagPort } from '../../../outbound';

describe('ProductGetTagsCase', () => {
  let readRepository: jest.Mocked<IProductReadRepositoryPort>;
  let tag: jest.Mocked<IProductTagPort>;
  let getTagsCase: ProductGetTagsCase;

  beforeEach(() => {
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.findOne.mockResolvedValue({
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 3,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    });
    tag = { find: jest.fn(), replace: jest.fn(), findProductIds: jest.fn() };
    tag.find.mockResolvedValue([{ id: '300', name: 'fragile' }]);
    getTagsCase = new ProductGetTagsCase(readRepository, tag);
  });

  describe('execute', () => {
    it('answers the tags of the product', async () => {
      const view = await getTagsCase.execute({ productId: '12' });

      expect(readRepository.findOne).toHaveBeenCalledWith('12');
      expect(tag.find).toHaveBeenCalledWith({ productId: '12' });
      expect(view).toEqual({ data: [{ id: '300', name: 'fragile' }] });
    });

    it('refuses an unknown product with PRODUCT_NOT_FOUND and reads no tags', async () => {
      readRepository.findOne.mockResolvedValue(null);

      await expect(getTagsCase.execute({ productId: '999' })).rejects.toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
      expect(tag.find).not.toHaveBeenCalled();
    });
  });
});
