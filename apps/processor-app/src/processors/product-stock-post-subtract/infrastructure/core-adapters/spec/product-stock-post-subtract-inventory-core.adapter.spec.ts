import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import { ProductStockPostSubtractInventoryCoreAdapter } from '../product-stock-post-subtract-inventory-core.adapter';

describe('ProductStockPostSubtractInventoryCoreAdapter', () => {
  let productStock: jest.Mocked<IProductStockCorePort>;
  let adapter: ProductStockPostSubtractInventoryCoreAdapter;

  beforeEach(() => {
    productStock = { lock: jest.fn(), move: jest.fn() };
    adapter = new ProductStockPostSubtractInventoryCoreAdapter(productStock);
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
