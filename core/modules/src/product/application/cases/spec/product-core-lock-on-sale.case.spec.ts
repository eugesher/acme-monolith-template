import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductCoreLockOnSaleCase } from '../product-core-lock-on-sale.case';
import type { IProductCoreLockOnSaleRepositoryPort } from '../../../outbound';

describe('ProductCoreLockOnSaleCase', () => {
  let repository: jest.Mocked<IProductCoreLockOnSaleRepositoryPort>;
  let lockOnSaleCase: ProductCoreLockOnSaleCase;

  beforeEach(() => {
    repository = { lockMany: jest.fn() };
    repository.lockMany.mockResolvedValue([
      { id: '100', status: ProductStatusEnum.ACTIVE },
      { id: '103', status: ProductStatusEnum.ARCHIVED },
    ]);
    lockOnSaleCase = new ProductCoreLockOnSaleCase(repository);
  });

  describe('execute', () => {
    it('locks every product once and answers the ones on sale', async () => {
      const onSaleProductIds = await lockOnSaleCase.execute({ productIds: ['103', '100', '103'] });

      expect(repository.lockMany).toHaveBeenCalledWith(['103', '100']);
      expect(onSaleProductIds).toEqual(['100']);
    });
  });
});
