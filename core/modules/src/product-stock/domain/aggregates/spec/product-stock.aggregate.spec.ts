import { ProductStockAggregate } from '../product-stock.aggregate';

describe('ProductStockAggregate', () => {
  let productStock: ProductStockAggregate;

  beforeEach(() => {
    productStock = ProductStockAggregate.reconstitute({
      productId: '12',
      sku: 'SKU-0001',
      onHand: 3,
    });
  });

  describe('toSnapshot', () => {
    it('answers the product with its sku and its stock on hand', () => {
      expect(productStock.toSnapshot()).toEqual({ productId: '12', sku: 'SKU-0001', onHand: 3 });
    });
  });

  describe('isInStock', () => {
    it.each([
      [1, true],
      [0, false],
      [-1, false],
    ])('for %d units on hand is %s', (onHand, isInStock) => {
      const checkedStock = ProductStockAggregate.reconstitute({
        productId: '12',
        sku: 'SKU-0001',
        onHand,
      });

      expect(checkedStock.isInStock).toBe(isInStock);
    });
  });

  describe('add', () => {
    it('adds the units as one movement', () => {
      const isAdded = productStock.add(5);

      expect(isAdded).toBe(true);
      expect(productStock.toSnapshot().onHand).toBe(8);
      expect(productStock.pendingChanges).toEqual([{ quantity: 5, orderProductId: null }]);
    });

    it.each([
      ['zero', 0],
      ['a negative quantity', -1],
      ['a fraction', 2.5],
      ['more than 100000', 100_001],
    ])('refuses %s with PRODUCT_STOCK_QUANTITY_INVALID', (_case, quantity) => {
      expect(() => productStock.add(quantity)).toThrow(
        expect.objectContaining({
          code: 'PRODUCT_STOCK_QUANTITY_INVALID',
          message: `Product restock quantity must be an integer from 1 to 100000, got ${quantity}`,
        }) as Error,
      );
      expect(productStock.pendingChanges).toEqual([]);
    });
  });

  describe('subtract', () => {
    it('subtracts every line as a movement of its order product', () => {
      const isSubtracted = productStock.subtract([
        { orderProductId: '620', quantity: 1 },
        { orderProductId: '621', quantity: 2 },
      ]);

      expect(isSubtracted).toBe(true);
      expect(productStock.toSnapshot().onHand).toBe(0);
      expect(productStock.pendingChanges).toEqual([
        { quantity: -1, orderProductId: '620' },
        { quantity: -2, orderProductId: '621' },
      ]);
    });

    it('answers false and moves nothing without lines', () => {
      const isSubtracted = productStock.subtract([]);

      expect(isSubtracted).toBe(false);
      expect(productStock.pendingChanges).toEqual([]);
    });

    it('refuses more units than on hand with PRODUCT_STOCK_INSUFFICIENT and moves nothing', () => {
      expect(() =>
        productStock.subtract([
          { orderProductId: '620', quantity: 2 },
          { orderProductId: '621', quantity: 2 },
        ]),
      ).toThrow(
        expect.objectContaining({
          code: 'PRODUCT_STOCK_INSUFFICIENT',
          message: 'Product 12 has 3 in stock, 4 requested',
          details: { productId: '12', requested: 4, available: 3 },
        }) as Error,
      );
      expect(productStock.toSnapshot().onHand).toBe(3);
      expect(productStock.pendingChanges).toEqual([]);
    });
  });
});
