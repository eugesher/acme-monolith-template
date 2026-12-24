import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { OrderTagNotFoundException } from '../../../domain';
import { OrderReplaceTagsCase } from '../order-replace-tags.case';
import type { IOrderReadRepositoryPort, IOrderTagPort } from '../../../outbound';

describe('OrderReplaceTagsCase', () => {
  let calls: string[];
  let readRepository: jest.Mocked<IOrderReadRepositoryPort>;
  let tag: jest.Mocked<IOrderTagPort>;
  let transaction: jest.Mocked<ITransactionPort>;
  let replaceTagsCase: OrderReplaceTagsCase;

  beforeEach(() => {
    calls = [];
    readRepository = { list: jest.fn(), findOne: jest.fn(), lockOne: jest.fn() };
    readRepository.lockOne.mockImplementation(() => {
      calls.push('lockOne');

      return Promise.resolve(true);
    });
    tag = { find: jest.fn(), replace: jest.fn(), findOrderIds: jest.fn() };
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
    replaceTagsCase = new OrderReplaceTagsCase(readRepository, tag, transaction);
  });

  describe('execute', () => {
    it('locks the order, then replaces its tags in the same transaction', async () => {
      const view = await replaceTagsCase.execute({ orderId: '12', tagIds: ['300'] });

      expect(view).toEqual({ data: [{ id: '300', name: 'fragile' }] });
      expect(readRepository.lockOne).toHaveBeenCalledWith('12');
      expect(tag.replace).toHaveBeenCalledWith({ orderId: '12', tagIds: ['300'] });
      expect(calls).toEqual(['begin', 'lockOne', 'replace', 'commit']);
    });

    it('refuses an unknown order with ORDER_NOT_FOUND and replaces nothing', async () => {
      readRepository.lockOne.mockResolvedValue(false);

      await expect(
        replaceTagsCase.execute({ orderId: '999', tagIds: ['300'] }),
      ).rejects.toMatchObject({
        code: 'ORDER_NOT_FOUND',
        message: 'Order 999 was not found',
      });
      expect(tag.replace).not.toHaveBeenCalled();
    });

    it('lets the refusal of missing tags roll the transaction back', async () => {
      tag.replace.mockRejectedValue(new OrderTagNotFoundException(['999']));

      await expect(
        replaceTagsCase.execute({ orderId: '12', tagIds: ['300', '999'] }),
      ).rejects.toMatchObject({
        code: 'ORDER_TAG_NOT_FOUND',
        message: 'Some of the tags do not exist',
        details: { missingTagIds: ['999'] },
      });
      expect(calls).not.toContain('commit');
    });
  });
});
