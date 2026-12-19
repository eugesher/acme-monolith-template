import { ProductStockGetOneModel } from '../product-stock-get-one.model';

describe('ProductStockGetOneModel', () => {
  describe('toSnapshot', () => {
    it('answers the product and its stock on hand', () => {
      const productStock = ProductStockGetOneModel.reconstitute({ productId: '12', onHand: 0 });

      expect(productStock.toSnapshot()).toEqual({ productId: '12', onHand: 0 });
    });
  });
});
