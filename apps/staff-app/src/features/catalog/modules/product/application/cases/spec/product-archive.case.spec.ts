import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import { ProductArchiveCase } from '../product-archive.case';

describe('ProductArchiveCase', () => {
  let productView: IProductCoreView;
  let product: jest.Mocked<IProductCorePort>;
  let archiveCase: ProductArchiveCase;

  beforeEach(() => {
    productView = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.ARCHIVED,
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
    product.archive.mockResolvedValue(productView);
    archiveCase = new ProductArchiveCase(product);
  });

  describe('execute', () => {
    it('archives the product on behalf of the staff user and answers it', async () => {
      const view = await archiveCase.execute({
        productId: '12',
        expectedVersion: 3,
        actorId: '2',
      });

      expect(view).toBe(productView);
      expect(product.archive).toHaveBeenCalledWith({
        productId: '12',
        expectedVersion: 3,
        actorType: 'staff-user',
        actorId: '2',
      });
    });
  });
});
