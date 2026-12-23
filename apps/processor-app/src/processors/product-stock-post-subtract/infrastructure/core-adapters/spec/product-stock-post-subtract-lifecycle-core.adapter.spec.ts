import { ActorTypeEnum } from '@acme-core/domain/actor';
import { ProductCoreArchiveOutcomeEnum, type IProductCorePort } from '@acme-core/contracts/product';

import { ProductStockPostSubtractLifecycleCoreAdapter } from '../product-stock-post-subtract-lifecycle-core.adapter';

describe('ProductStockPostSubtractLifecycleCoreAdapter', () => {
  let product: jest.Mocked<IProductCorePort>;
  let adapter: ProductStockPostSubtractLifecycleCoreAdapter;

  beforeEach(() => {
    product = { archive: jest.fn(), lockOnSale: jest.fn() };
    adapter = new ProductStockPostSubtractLifecycleCoreAdapter(product);
  });

  describe('archive', () => {
    it('archives the product through the core module without an expected version', async () => {
      product.archive.mockResolvedValue({
        outcome: ProductCoreArchiveOutcomeEnum.ARCHIVED,
        currentVersion: 2,
      });

      const view = await adapter.archive({
        productId: '106',
        actorType: ActorTypeEnum.CUSTOMER,
        actorId: '101',
      });

      expect(product.archive).toHaveBeenCalledWith({
        productId: '106',
        expectedVersion: undefined,
        actorType: 'customer',
        actorId: '101',
      });
      expect(view).toEqual({ archived: true });
    });

    it.each([
      ProductCoreArchiveOutcomeEnum.ALREADY_ARCHIVED,
      ProductCoreArchiveOutcomeEnum.NOT_FOUND,
      ProductCoreArchiveOutcomeEnum.VERSION_MISMATCH,
    ])('answers not archived for %s', async (outcome) => {
      product.archive.mockResolvedValue({ outcome, currentVersion: 2 });

      const view = await adapter.archive({
        productId: '106',
        actorType: ActorTypeEnum.CUSTOMER,
        actorId: '101',
      });

      expect(view).toEqual({ archived: false });
    });
  });
});
