import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import { ProductInventoryCoreAdapter } from '../product-inventory-core.adapter';

describe('ProductInventoryCoreAdapter', () => {
  let productStock: jest.Mocked<IProductStockCorePort>;
  let adapter: ProductInventoryCoreAdapter;

  beforeEach(() => {
    productStock = { lock: jest.fn(), move: jest.fn() };
    adapter = new ProductInventoryCoreAdapter(productStock);
  });

  describe('lock', () => {
    it('locks the products through the core module and answers their stock', async () => {
      productStock.lock.mockResolvedValue([{ productId: '106', quantity: 0 }]);

      const stock = await adapter.lock({ productIds: ['106'] });

      expect(productStock.lock).toHaveBeenCalledWith({ productIds: ['106'] });
      expect(stock).toEqual([{ productId: '106', quantity: 0 }]);
    });
  });
});
