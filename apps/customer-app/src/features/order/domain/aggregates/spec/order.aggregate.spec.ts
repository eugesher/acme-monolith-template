import { OrderAggregate } from '../order.aggregate';

describe('OrderAggregate', () => {
  describe('initCandidate', () => {
    it('initializes one line of one unit per requested product in the request order', () => {
      const candidate = OrderAggregate.initCandidate({
        customerId: 'customer-1',
        productIds: ['100', '103', '100'],
        onSaleProductIds: ['100', '103'],
      });

      expect(candidate).toEqual({
        customerId: 'customer-1',
        lines: [
          { productId: '100', quantity: 1 },
          { productId: '103', quantity: 1 },
          { productId: '100', quantity: 1 },
        ],
      });
    });

    it('refuses an empty order with ORDER_EMPTY', () => {
      expect(() =>
        OrderAggregate.initCandidate({
          customerId: 'customer-1',
          productIds: [],
          onSaleProductIds: [],
        }),
      ).toThrow(
        expect.objectContaining({
          code: 'ORDER_EMPTY',
          message: 'An order must contain at least one product',
        }) as Error,
      );
    });

    it('refuses products that are not on sale with ORDER_PRODUCT_NOT_FOUND and names each once', () => {
      expect(() =>
        OrderAggregate.initCandidate({
          customerId: 'customer-1',
          productIds: ['100', '999', '998', '999'],
          onSaleProductIds: ['100'],
        }),
      ).toThrow(
        expect.objectContaining({
          code: 'ORDER_PRODUCT_NOT_FOUND',
          message: 'Some of the products do not exist',
          details: { missingProductIds: ['999', '998'] },
        }) as Error,
      );
    });
  });

  describe('reconstitute', () => {
    it('refuses a stored order without lines with a fault of the server', () => {
      const reconstitute = () =>
        OrderAggregate.reconstitute({
          id: '600',
          customerId: 'customer-1',
          createdAt: new Date('2026-01-03T00:00:00.000Z'),
          lines: [],
        });

      expect(reconstitute).toThrow('Order 600 is stored with an invalid list of lines');
      expect(reconstitute).not.toThrow(
        expect.objectContaining({ code: expect.any(String) as string }) as Error,
      );
    });
  });

  describe('toSnapshot', () => {
    it('answers the stored order with its owner and its lines of one unit', () => {
      const order = OrderAggregate.reconstitute({
        id: '600',
        customerId: 'customer-1',
        createdAt: new Date('2026-01-03T00:00:00.000Z'),
        lines: [
          { id: '601', productId: '100' },
          { id: '602', productId: '100' },
        ],
      });

      expect(order.toSnapshot()).toEqual({
        id: '600',
        customerId: 'customer-1',
        createdAt: '2026-01-03T00:00:00.000Z',
        lines: [
          { id: '601', productId: '100', quantity: 1 },
          { id: '602', productId: '100', quantity: 1 },
        ],
      });
    });
  });
});
