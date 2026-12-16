import { ProductCoreArchiveOutcomeEnum, type IProductCorePort } from '@acme-core/contracts/product';

import { ProductSoldOutArchiveProductCoreAdapter } from '../product-sold-out-archive-product-core.adapter';

describe('ProductSoldOutArchiveProductCoreAdapter', () => {
  let product: jest.Mocked<IProductCorePort>;
  let adapter: ProductSoldOutArchiveProductCoreAdapter;

  beforeEach(() => {
    product = { archive: jest.fn() };
    adapter = new ProductSoldOutArchiveProductCoreAdapter(product);
  });

  describe('archive', () => {
    it('archives the product through the core module without an expected version, with the system as the actor', async () => {
      product.archive.mockResolvedValue({
        outcome: ProductCoreArchiveOutcomeEnum.ARCHIVED,
        currentVersion: 2,
      });

      const view = await adapter.archive({ productId: '106' });

      expect(product.archive).toHaveBeenCalledWith({
        productId: '106',
        expectedVersion: undefined,
        actorType: 'system',
        actorId: null,
      });
      expect(view).toEqual({ archived: true });
    });

    it.each([
      ProductCoreArchiveOutcomeEnum.ALREADY_ARCHIVED,
      ProductCoreArchiveOutcomeEnum.NOT_FOUND,
      ProductCoreArchiveOutcomeEnum.VERSION_MISMATCH,
    ])('answers not archived for %s', async (outcome) => {
      product.archive.mockResolvedValue({ outcome, currentVersion: 2 });

      const view = await adapter.archive({ productId: '106' });

      expect(view).toEqual({ archived: false });
    });
  });
});
