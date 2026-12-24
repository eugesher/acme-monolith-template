import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import { ProductUpdateCase } from '../product-update.case';

describe('ProductUpdateCase', () => {
  let productView: IProductCoreView;
  let product: jest.Mocked<IProductCorePort>;
  let updateCase: ProductUpdateCase;

  beforeEach(() => {
    productView = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ACTIVE,
      version: 4,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };
    product = {
      create: jest.fn(),
      update: jest.fn(),
      publish: jest.fn(),
      archive: jest.fn(),
      archiveSoldOut: jest.fn(),
      lockOnSale: jest.fn(),
    };
    product.update.mockResolvedValue(productView);
    updateCase = new ProductUpdateCase(product);
  });

  describe('execute', () => {
    it('updates the product and answers it', async () => {
      const view = await updateCase.execute({ productId: '12', name: 'Lamp', expectedVersion: 3 });

      expect(view).toBe(productView);
      expect(product.update).toHaveBeenCalledWith({
        productId: '12',
        name: 'Lamp',
        expectedVersion: 3,
      });
    });
  });
});
