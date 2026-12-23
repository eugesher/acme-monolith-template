import type { IProductStockCorePort } from '@acme-core/contracts/product-stock';

import { ProductStockPostSubtractInventoryCoreAdapter } from '../product-stock-post-subtract-inventory-core.adapter';

describe('ProductStockPostSubtractInventoryCoreAdapter', () => {
  let productStock: jest.Mocked<IProductStockCorePort>;
  let adapter: ProductStockPostSubtractInventoryCoreAdapter;

  beforeEach(() => {
    productStock = { add: jest.fn(), lockIsInStock: jest.fn(), subtract: jest.fn() };
    adapter = new ProductStockPostSubtractInventoryCoreAdapter(productStock);
  });

  describe('lockIsInStock', () => {
    it('locks the product through the core module and answers whether it is in stock', async () => {
      productStock.lockIsInStock.mockResolvedValue(true);

      const isInStock = await adapter.lockIsInStock({ productId: '106' });

      expect(productStock.lockIsInStock).toHaveBeenCalledWith({ productId: '106' });
      expect(isInStock).toBe(true);
    });
  });
});
