import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import { ProductPublishCase } from '../product-publish.case';

describe('ProductPublishCase', () => {
  let productView: IProductCoreView;
  let product: jest.Mocked<IProductCorePort>;
  let publishCase: ProductPublishCase;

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
    product.publish.mockResolvedValue(productView);
    publishCase = new ProductPublishCase(product);
  });

  describe('execute', () => {
    it('publishes the product on behalf of the staff user and answers it', async () => {
      const view = await publishCase.execute({
        productId: '12',
        expectedVersion: 3,
        actorId: '2',
      });

      expect(view).toBe(productView);
      expect(product.publish).toHaveBeenCalledWith({
        productId: '12',
        expectedVersion: 3,
        actorType: 'staff-user',
        actorId: '2',
      });
    });
  });
});
