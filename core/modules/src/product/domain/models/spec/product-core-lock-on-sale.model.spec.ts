import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductCoreLockOnSaleModel } from '../product-core-lock-on-sale.model';

describe('ProductCoreLockOnSaleModel', () => {
  describe('isOnSale', () => {
    it.each([
      [ProductStatusEnum.DRAFT, false],
      [ProductStatusEnum.ACTIVE, true],
      [ProductStatusEnum.ARCHIVED, false],
    ])('for a product in %s is %s', (status, isOnSale) => {
      const product = ProductCoreLockOnSaleModel.reconstitute({ id: '100', status });

      expect(product.isOnSale).toBe(isOnSale);
    });
  });

  describe('toOnSaleIds', () => {
    it('answers the ids of the products on sale', () => {
      const onSaleIds = ProductCoreLockOnSaleModel.toOnSaleIds([
        { id: '100', status: ProductStatusEnum.ACTIVE },
        { id: '101', status: ProductStatusEnum.DRAFT },
        { id: '103', status: ProductStatusEnum.ACTIVE },
      ]);

      expect(onSaleIds).toEqual(['100', '103']);
    });
  });
});
