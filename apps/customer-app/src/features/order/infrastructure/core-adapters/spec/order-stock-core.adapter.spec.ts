import {
  ProductStockCoreInsufficientException,
  type IProductStockCorePort,
} from '@acme-core/contracts/product-stock';

import { OrderStockCoreAdapter } from '../order-stock-core.adapter';

describe('OrderStockCoreAdapter', () => {
  let productStock: jest.Mocked<IProductStockCorePort>;
  let adapter: OrderStockCoreAdapter;

  beforeEach(() => {
    productStock = { add: jest.fn(), lockIsInStock: jest.fn(), subtract: jest.fn() };
    adapter = new OrderStockCoreAdapter(productStock);
  });

  describe('subtract', () => {
    it('subtracts the units of every order line on behalf of the customer', async () => {
      await adapter.subtract({
        customerId: 'customer-1',
        lines: [
          { id: '620', productId: '100', quantity: 1 },
          { id: '621', productId: '100', quantity: 1 },
        ],
      });

      expect(productStock.subtract).toHaveBeenCalledWith({
        lines: [
          { orderProductId: '620', productId: '100', quantity: 1 },
          { orderProductId: '621', productId: '100', quantity: 1 },
        ],
        actorType: 'customer',
        actorId: 'customer-1',
      });
    });

    it('turns a refusal for lack of stock into ORDER_STOCK_INSUFFICIENT with its details', async () => {
      productStock.subtract.mockRejectedValue(
        new ProductStockCoreInsufficientException('103', 4, 3),
      );

      await expect(adapter.subtract({ customerId: 'customer-1', lines: [] })).rejects.toMatchObject(
        {
          code: 'ORDER_STOCK_INSUFFICIENT',
          message: 'Product 103 has 3 in stock, 4 requested',
          details: { productId: '103', requested: 4, available: 3 },
        },
      );
    });

    it('passes any other failure through', async () => {
      productStock.subtract.mockRejectedValue(new Error('lock wait timeout'));

      await expect(adapter.subtract({ customerId: 'customer-1', lines: [] })).rejects.toThrow(
        'lock wait timeout',
      );
    });
  });
});
