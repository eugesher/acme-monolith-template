import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { ProductTagNotFoundException } from '../../../domain';
import { ProductReplaceTagsCase } from '../product-replace-tags.case';
import type { IProductReadRepositoryPort, IProductTagPort } from '../../../outbound';

describe('ProductReplaceTagsCase', () => {
  let calls: string[];
  let readRepository: jest.Mocked<IProductReadRepositoryPort>;
  let tag: jest.Mocked<IProductTagPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let replaceTagsCase: ProductReplaceTagsCase;

  beforeEach(() => {
    calls = [];
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(true);
    });
    tag = { find: jest.fn(), replace: jest.fn(), findProductIds: jest.fn() };
    tag.replace.mockImplementation(() => {
      calls.push('replace');

      return Promise.resolve([{ id: '300', name: 'fragile' }]);
    });
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation(async (work) => {
      calls.push('begin');

      const result = await work();

      calls.push('commit');

      return result;
    });
    replaceTagsCase = new ProductReplaceTagsCase(readRepository, tag, transaction);
  });

  describe('execute', () => {
    it('locks the product, then replaces its tags in the same transaction', async () => {
      const view = await replaceTagsCase.execute({ productId: '12', tagIds: ['300'] });

      expect(view).toEqual({ data: [{ id: '300', name: 'fragile' }] });
      expect(readRepository.lockOne).toHaveBeenCalledWith('12');
      expect(tag.replace).toHaveBeenCalledWith({ productId: '12', tagIds: ['300'] });
      expect(calls).toEqual(['begin', 'lockOne', 'replace', 'commit']);
    });

    it('refuses an unknown product with PRODUCT_NOT_FOUND and replaces nothing', async () => {
      readRepository.lockOne.mockResolvedValue(false);

      await expect(
        replaceTagsCase.execute({ productId: '999', tagIds: ['300'] }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_NOT_FOUND',
        message: 'Product 999 was not found',
      });
      expect(tag.replace).not.toHaveBeenCalled();
    });

    it('lets the refusal of missing tags roll the transaction back', async () => {
      tag.replace.mockRejectedValue(new ProductTagNotFoundException(['999']));

      await expect(
        replaceTagsCase.execute({ productId: '12', tagIds: ['300', '999'] }),
      ).rejects.toMatchObject({
        code: 'PRODUCT_TAG_NOT_FOUND',
        message: 'Some of the tags do not exist',
        details: { missingTagIds: ['999'] },
      });
      expect(calls).not.toContain('commit');
    });
  });
});
