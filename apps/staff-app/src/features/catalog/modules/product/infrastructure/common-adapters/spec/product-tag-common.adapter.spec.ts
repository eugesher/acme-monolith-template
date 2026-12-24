import { TagCommonReplaceOutcomeEnum, type ITagCommonPort } from '@acme-staff/contracts/tag';

import { ProductTagCommonAdapter } from '../product-tag-common.adapter';

describe('ProductTagCommonAdapter', () => {
  let tag: jest.Mocked<ITagCommonPort>;
  let adapter: ProductTagCommonAdapter;

  beforeEach(() => {
    tag = { find: jest.fn(), replace: jest.fn(), findSubjectIds: jest.fn() };
    tag.find.mockResolvedValue([{ id: '300', name: 'fragile' }]);
    tag.findSubjectIds.mockResolvedValue(['100']);
    adapter = new ProductTagCommonAdapter(tag);
  });

  describe('find', () => {
    it('reads the tags of the product through the common module', async () => {
      const tags = await adapter.find({ productId: '100' });

      expect(tag.find).toHaveBeenCalledWith({ subjectType: 'product', subjectId: '100' });
      expect(tags).toEqual([{ id: '300', name: 'fragile' }]);
    });
  });

  describe('replace', () => {
    it.each([TagCommonReplaceOutcomeEnum.REPLACED, TagCommonReplaceOutcomeEnum.UNCHANGED])(
      'replaces the tags of the product through the common module and answers them for the outcome %s',
      async (outcome) => {
        tag.replace.mockResolvedValue({
          outcome,
          tags: [{ id: '300', name: 'fragile' }],
          missingTagIds: [],
        });

        const tags = await adapter.replace({ productId: '100', tagIds: ['300'] });

        expect(tag.replace).toHaveBeenCalledWith({
          subjectType: 'product',
          subjectId: '100',
          tagIds: ['300'],
        });
        expect(tags).toEqual([{ id: '300', name: 'fragile' }]);
      },
    );

    it('refuses missing tags with PRODUCT_TAG_NOT_FOUND and their ids', async () => {
      tag.replace.mockResolvedValue({
        outcome: TagCommonReplaceOutcomeEnum.TAG_NOT_FOUND,
        tags: [],
        missingTagIds: ['999'],
      });

      await expect(
        adapter.replace({ productId: '100', tagIds: ['300', '999'] }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_TAG_NOT_FOUND',
        message: 'Some of the tags do not exist',
        details: { missingTagIds: ['999'] },
      });
    });
  });

  describe('findProductIds', () => {
    it('reads the ids of the products that carry the tag', async () => {
      const productIds = await adapter.findProductIds({ tagId: '300' });

      expect(tag.findSubjectIds).toHaveBeenCalledWith({
        subjectType: 'product',
        tagId: '300',
      });
      expect(productIds).toEqual(['100']);
    });
  });
});
