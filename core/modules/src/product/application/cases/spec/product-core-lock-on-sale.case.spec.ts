import { ProductStatusEnum } from '@acme-core/domain/product';

import { ProductAggregate } from '../../../domain';
import { ProductCoreLockOnSaleCase } from '../product-core-lock-on-sale.case';
import type { IProductCoreRepositoryPort } from '../../../outbound';

describe('ProductCoreLockOnSaleCase', () => {
  let repository: jest.Mocked<IProductCoreRepositoryPort>;
  let lockOnSaleCase: ProductCoreLockOnSaleCase;

  beforeEach(() => {
    repository = {
      findOne: jest.fn(),
      lockOne: jest.fn(),
      lockMany: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
    };
    repository.lockMany.mockResolvedValue(
      [
        { id: '100', status: ProductStatusEnum.ACTIVE },
        { id: '101', status: ProductStatusEnum.DRAFT },
        { id: '102', status: ProductStatusEnum.ARCHIVED },
        { id: '103', status: ProductStatusEnum.ACTIVE },
      ].map(({ id, status }) =>
        ProductAggregate.reconstitute({
          id,
          sku: `SKU-${id}`,
          name: 'Lamp',
          status,
          version: 1,
          createdAt: new Date('2026-01-01T00:00:00.000Z'),
          updatedAt: new Date('2026-01-01T00:00:00.000Z'),
        }),
      ),
    );
    lockOnSaleCase = new ProductCoreLockOnSaleCase(repository);
  });

  describe('execute', () => {
    it('locks every product once and answers the ids of those on sale', async () => {
      const productIds = await lockOnSaleCase.execute({
        productIds: ['100', '101', '100', '102', '103'],
      });

      expect(repository.lockMany).toHaveBeenCalledWith(['100', '101', '102', '103']);
      expect(productIds).toEqual(['100', '103']);
    });
  });
});
