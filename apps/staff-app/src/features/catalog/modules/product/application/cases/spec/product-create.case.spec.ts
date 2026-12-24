import { ProductStatusEnum } from '@acme-core/domain/product';
import type { IProductCorePort, IProductCoreView } from '@acme-core/contracts/product';

import { ProductCreateCase } from '../product-create.case';

describe('ProductCreateCase', () => {
  let productView: IProductCoreView;
  let product: jest.Mocked<IProductCorePort>;
  let createCase: ProductCreateCase;

  beforeEach(() => {
    productView = {
      id: '12',
      sku: 'SKU-0001',
      name: 'Lamp',
      status: ProductStatusEnum.DRAFT,
      version: 1,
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
    product.create.mockResolvedValue(productView);
    createCase = new ProductCreateCase(product);
  });

  describe('execute', () => {
    it('creates the product on behalf of the staff user and answers it', async () => {
      const view = await createCase.execute({ sku: 'SKU-0001', name: 'Lamp', actorId: '2' });

      expect(view).toBe(productView);
      expect(product.create).toHaveBeenCalledWith({
        sku: 'SKU-0001',
        name: 'Lamp',
        actorType: 'staff-user',
        actorId: '2',
      });
    });
  });
});
