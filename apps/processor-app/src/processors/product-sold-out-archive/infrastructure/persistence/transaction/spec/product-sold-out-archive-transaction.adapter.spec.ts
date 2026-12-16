import type { ITransactionPort } from '@acme-libs/contracts/local-storage';

import { ProductSoldOutArchiveTransactionAdapter } from '../product-sold-out-archive-transaction.adapter';

describe('ProductSoldOutArchiveTransactionAdapter', () => {
  let transaction: jest.Mocked<ITransactionPort>;
  let adapter: ProductSoldOutArchiveTransactionAdapter;

  beforeEach(() => {
    transaction = { run: jest.fn(), afterCommit: jest.fn() };
    transaction.run.mockImplementation((work) => work());
    adapter = new ProductSoldOutArchiveTransactionAdapter(transaction);
  });

  describe('run', () => {
    it('runs the work in a transaction of the local storage lib and answers its result', async () => {
      const work = jest.fn().mockResolvedValue('result');

      const result = await adapter.run(work);

      expect(result).toBe('result');
      expect(transaction.run).toHaveBeenCalledWith(work);
    });
  });
});
