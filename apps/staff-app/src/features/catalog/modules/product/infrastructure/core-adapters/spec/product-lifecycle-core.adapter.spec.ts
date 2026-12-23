import { ProductCoreArchiveOutcomeEnum, type IProductCorePort } from '@acme-core/contracts/product';

import { ProductLifecycleCoreAdapter } from '../product-lifecycle-core.adapter';

describe('ProductLifecycleCoreAdapter', () => {
  let product: jest.Mocked<IProductCorePort>;
  let adapter: ProductLifecycleCoreAdapter;

  beforeEach(() => {
    product = { archive: jest.fn(), lockOnSale: jest.fn() };
    adapter = new ProductLifecycleCoreAdapter(product);
  });

  describe('archive', () => {
    it('archives the product of the command through the core module', async () => {
      product.archive.mockResolvedValue({
        outcome: ProductCoreArchiveOutcomeEnum.ARCHIVED,
        currentVersion: 4,
      });

      const view = await adapter.archive({ productId: '12', expectedVersion: 3, actorId: '2' });

      expect(product.archive).toHaveBeenCalledWith({
        productId: '12',
        expectedVersion: 3,
        actorType: 'staff-user',
        actorId: '2',
      });
      expect(view).toEqual({ outcome: 'archived', currentVersion: 4 });
    });

    it.each([
      [ProductCoreArchiveOutcomeEnum.ALREADY_ARCHIVED, 'already-archived'],
      [ProductCoreArchiveOutcomeEnum.NOT_FOUND, 'not-found'],
      [ProductCoreArchiveOutcomeEnum.VERSION_MISMATCH, 'version-mismatch'],
    ])('turns the core outcome %s into %s', async (outcome, expected) => {
      product.archive.mockResolvedValue({ outcome, currentVersion: 5 });

      const view = await adapter.archive({
        productId: '12',
        expectedVersion: undefined,
        actorId: '2',
      });

      expect(view).toEqual({ outcome: expected, currentVersion: 5 });
    });
  });
});
